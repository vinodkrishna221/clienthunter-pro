import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import { fetchLeadsForScoring, prioritizeLeads, processLead as processAILead } from '@/ai/index';
import { fetchScoredLeads, processLead as processPreviewLead } from '@/preview/index';
import { fetchReadyLeads, processLead as processOutboundLead } from '@/outbound/index';

export const maxDuration = 300; // 5 minutes — covers AI + Preview + Outbound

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

    // ── Inject settings ─────────────────────────────────────────────────────
    if (variables && typeof variables === 'object') {
      Object.entries(variables).forEach(([key, value]) => {
        if (typeof value === 'string') {
          process.env[key] = value;
        }
      });
    }

    const supabase = getSupabase();

    // ═══════════════════════════════════════════════════════════════════════
    // Stage 1: AI Scoring
    // ═══════════════════════════════════════════════════════════════════════
    console.log('[Process] Stage 1: AI Scoring');
    let scoredCount = 0;
    let aiFailedCount = 0;

    try {
      const leads = await fetchLeadsForScoring();
      console.log(`[Process] Found ${leads.length} leads to score`);

      if (leads.length > 0) {
        // Process only the top 15 leads per run to avoid Vercel's 300s timeout
        const prioritized = prioritizeLeads(leads).slice(0, 15);

        for (const lead of prioritized) {
          const result = await processAILead(lead);
          if (result === 'scored') {
            scoredCount++;
          } else if (result === 'failed') {
            aiFailedCount++;
          }
        }
      }

      console.log(`[Process] AI complete: ${scoredCount} scored, ${aiFailedCount} failed`);
    } catch (err) {
      console.error('[Process] AI stage error:', err);
    }

    // Update pipeline_runs
    try {
      if (datasetId) {
        await supabase
          .from('pipeline_runs')
          .update({ stage: 'preview', scored_count: scoredCount })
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
      const scoredLeads = await fetchScoredLeads();
      console.log(`[Process] Found ${scoredLeads.length} leads for preview`);

      for (const lead of scoredLeads) {
        const result = await processPreviewLead(lead);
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
      const readyLeads = await fetchReadyLeads();
      console.log(`[Process] Found ${readyLeads.length} leads for outbound`);

      const delayMs = parseInt(process.env.OUTBOUND_DELAY_MS ?? '30000', 10);

      for (let i = 0; i < readyLeads.length; i++) {
        const lead = readyLeads[i];
        if (!lead) continue;
        const result = await processOutboundLead(lead);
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
      scored: scoredCount,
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
