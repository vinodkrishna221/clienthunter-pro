import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import { getVariable } from '@/settings/settings-manager';
import type { Credentials } from '@/settings/settings-manager';
import { runProgrammaticScoring } from '@/ai/scorer';
import { fetchLeadsForScoring, prioritizeLeads, processLead as processAILead } from '@/ai/index';
import { fetchScoredLeads, processLead as processPreviewLead } from '@/preview/index';
import { fetchReadyLeads, processLead as processOutboundLead } from '@/outbound/index';

export const maxDuration = 300; // 5 minutes — covers AI + Preview + Outbound
export const dynamic = 'force-dynamic'; // Never cache; always execute fresh

/**
 * POST /api/pipeline/process
 *
 * Called by the Apify webhook after leads are saved to Supabase.
 * Runs the remaining pipeline stages sequentially:
 *   1. AI scoring
 *   2. Preview generation
 *   3. Outbound sending
 *
 * Each stage reads from Supabase (status-based) so it is safe to re-run.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { variables, datasetId } = body;

    // ── Build isolated credentials from client-sent variables ────────────
    const credentials: Credentials = (variables && typeof variables === 'object')
      ? variables as Credentials
      : {};

    const supabase = getSupabase(credentials);

    // ═══════════════════════════════════════════════════════════════════════
    // Stage 1a: Programmatic Scoring (FREE — no API calls)
    // Scores all 'new' leads instantly, deletes those scoring < 60
    // ═══════════════════════════════════════════════════════════════════════
    console.log('[Process] Stage 1a: Programmatic Scoring');
    let localScoredCount = 0;
    let localDeletedCount = 0;

    try {
      const localResult = await runProgrammaticScoring(credentials);
      localScoredCount = localResult.scored;
      localDeletedCount = localResult.deleted;
      console.log(`[Process] Programmatic scoring done: ${localScoredCount} passed, ${localDeletedCount} deleted`);
    } catch (err) {
      console.error('[Process] Programmatic scoring error:', err);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // Stage 1b: AI Message Generation (paid — only for high-quality leads)
    // Reads 'scored' leads that have no message yet and generates outreach copy
    // ═══════════════════════════════════════════════════════════════════════
    console.log('[Process] Stage 1b: AI Message Generation');
    let messagedCount = 0;
    let aiFailedCount = 0;

    try {
      const leads = await fetchLeadsForScoring(credentials);
      console.log(`[Process] Found ${leads.length} high-quality leads for message generation`);

      if (leads.length > 0) {
        // Process ALL scored leads — no cap needed because:
        // - Programmatic scoring already filtered out ~60-70% of leads
        // - We pace requests with a delay to avoid OpenRouter rate limits
        const prioritized = prioritizeLeads(leads);

        // Delay between OpenRouter calls (default 2s). Keeps us well under
        // most free-tier RPM limits. With 30 leads: 30 × 3s ≈ 90s total.
        const aiDelayMs = parseInt(getVariable('AI_REQUEST_DELAY_MS', credentials) ?? '2000', 10);

        for (let i = 0; i < prioritized.length; i++) {
          const lead = prioritized[i];
          if (!lead) continue;

          const result = await processAILead(lead, credentials);
          if (result === 'messaged') {
            messagedCount++;
          } else {
            aiFailedCount++;
          }

          // Pace requests — skip delay after the last lead
          if (i < prioritized.length - 1) {
            await new Promise((resolve) => setTimeout(resolve, aiDelayMs));
          }
        }
      }

      console.log(`[Process] AI messaging done: ${messagedCount} messaged, ${aiFailedCount} failed`);
    } catch (err) {
      console.error('[Process] AI message stage error:', err);
    }


    // Update pipeline_runs
    try {
      if (datasetId) {
        await supabase
          .from('pipeline_runs')
          .update({ stage: 'preview', scored_count: localScoredCount })
          .eq('dataset_id', datasetId);
      }
    } catch {
      // non-fatal
    }

    // ═══════════════════════════════════════════════════════════════════════
    // Stage 2: Preview Generation
    // ═══════════════════════════════════════════════════════════════════════
    console.log('[Process] Stage 2: Preview Generation');
    let previewReady = 0;
    let previewFailed = 0;

    try {
      const scoredLeads = await fetchScoredLeads(credentials);
      console.log(`[Process] Found ${scoredLeads.length} leads for preview`);

      for (const lead of scoredLeads) {
        const result = await processPreviewLead(lead, credentials);
        if (result === 'ready_to_send') {
          previewReady++;
        } else {
          previewFailed++;
        }
      }

      console.log(`[Process] Preview complete: ${previewReady} ready, ${previewFailed} failed`);
    } catch (err) {
      console.error('[Process] Preview stage error:', err);
    }

    // Update pipeline_runs
    try {
      if (datasetId) {
        await supabase
          .from('pipeline_runs')
          .update({ stage: 'outbound', preview_count: previewReady })
          .eq('dataset_id', datasetId);
      }
    } catch {
      // non-fatal
    }

    // ═══════════════════════════════════════════════════════════════════════
    // Stage 3: Outbound
    // ═══════════════════════════════════════════════════════════════════════
    console.log('[Process] Stage 3: Outbound');
    let sentCount = 0;
    let outboundFailed = 0;

    try {
      const readyLeads = await fetchReadyLeads(credentials);
      console.log(`[Process] Found ${readyLeads.length} leads for outbound`);

      const delayMs = parseInt(getVariable('OUTBOUND_DELAY_MS', credentials) ?? '30000', 10);

      for (let i = 0; i < readyLeads.length; i++) {
        const lead = readyLeads[i];
        if (!lead) continue;
        const result = await processOutboundLead(lead, credentials);
        if (result === 'sent') {
          sentCount++;
        } else {
          outboundFailed++;
        }

        // Rate-limiting delay between sends
        if (i < readyLeads.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
      }

      console.log(`[Process] Outbound complete: ${sentCount} sent, ${outboundFailed} failed`);
    } catch (err) {
      console.error('[Process] Outbound stage error:', err);
    }

    // ── Final pipeline_runs update ──────────────────────────────────────────
    try {
      if (datasetId) {
        await supabase
          .from('pipeline_runs')
          .update({
            stage: 'complete',
            status: 'done',
            sent_count: sentCount,
            failed_count: aiFailedCount + previewFailed + outboundFailed,
            completed_at: new Date().toISOString(),
          })
          .eq('dataset_id', datasetId);
      }
    } catch {
      // non-fatal
    }

    console.log('[Process] ✅ Pipeline complete');

    return NextResponse.json({
      success: true,
      localScored: localScoredCount,
      localDeleted: localDeletedCount,
      messaged: messagedCount,
      previewed: previewReady,
      sent: sentCount,
      failed: aiFailedCount + previewFailed + outboundFailed,
    });
  } catch (error) {
    console.error('[Process] Fatal error:', error);
    return NextResponse.json(
      { error: 'Pipeline processing failed' },
      { status: 500 },
    );
  }
}
