import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import { getVariable } from '@/settings/settings-manager';
import type { ScrapedLead } from '@/scraper/types';

export const maxDuration = 60;
// Do not cache this webhook endpoint
export const dynamic = 'force-dynamic';

/**
 * POST /api/webhooks/apify
 *
 * Called BY Apify when the scraper run finishes (succeeds or fails).
 * 1. Fetches dataset items from Apify
 * 2. Maps and upserts leads into Supabase
 * 3. Triggers the AI processing stage via internal HTTP call
 */
export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const { datasetId, status, businessType, variables } = payload;

    console.log(`[Apify Webhook] Received callback — status: ${status}, datasetId: ${datasetId}`);

    // ── Inject settings from the original request ───────────────────────────
    if (variables && typeof variables === 'object') {
      Object.entries(variables).forEach(([key, value]) => {
        if (typeof value === 'string') {
          process.env[key] = value;
        }
      });
    }

    // ── Update pipeline_runs stage ──────────────────────────────────────────
    const supabase = getSupabase();
    try {
      await supabase
        .from('pipeline_runs')
        .update({ stage: 'processing_webhook', status: status === 'SUCCEEDED' ? 'running' : 'failed' })
        .eq('dataset_id', datasetId);
    } catch {
      console.warn('[Apify Webhook] Could not update pipeline_runs');
    }

    // ── Handle failure ──────────────────────────────────────────────────────
    if (status !== 'SUCCEEDED') {
      console.error(`[Apify Webhook] Run did not succeed: ${status}`);
      return NextResponse.json({ received: true, status: 'run_failed' });
    }

    if (!datasetId) {
      console.error('[Apify Webhook] No datasetId in payload');
      return NextResponse.json({ error: 'Missing datasetId' }, { status: 400 });
    }

    // ── Fetch dataset items from Apify ──────────────────────────────────────
    const apiKey = getVariable('APIFY_API_TOKEN');
    if (!apiKey) {
      console.error('[Apify Webhook] No APIFY_API_TOKEN in env');
      return NextResponse.json({ error: 'Missing APIFY_API_TOKEN' }, { status: 500 });
    }

    const datasetUrl = `https://api.apify.com/v2/datasets/${datasetId}/items?token=${apiKey}`;
    const datasetResponse = await fetch(datasetUrl);

    if (!datasetResponse.ok) {
      const text = await datasetResponse.text();
      console.error(`[Apify Webhook] Dataset fetch failed: ${text}`);
      return NextResponse.json({ error: `Dataset fetch failed: ${text}` }, { status: 502 });
    }

    const data = await datasetResponse.json() as Record<string, unknown>[];
    console.log(`[Apify Webhook] Fetched ${data.length} items from dataset`);

    if (!Array.isArray(data) || data.length === 0) {
      console.log('[Apify Webhook] No items in dataset');
      return NextResponse.json({ received: true, leads: 0 });
    }

    // ── Map raw Apify data to ScrapedLead format ────────────────────────────
    const now = new Date().toISOString();
    const bType = businessType ?? '';

    const leads: (ScrapedLead & { status: string })[] = data
      .filter((item) => {
        if (!item.title || !item.address) return false;
        if (item.permanentlyClosed === true) return false;
        if (item.businessStatus === 'PERMANENTLY_CLOSED') return false;
        return true;
      })
      .map((item) => {
        // Extract emails
        const rawEmails: string[] = [];
        if (Array.isArray(item.emails)) {
          for (const e of item.emails) {
            if (typeof e === 'string') rawEmails.push(e);
            else if (e && typeof e === 'object' && 'email' in e && typeof (e as Record<string, unknown>).email === 'string') {
              rawEmails.push((e as Record<string, unknown>).email as string);
            }
          }
        }

        // Extract social media
        const socialMedia = item.socialMedia as Record<string, string> | undefined;
        const instagramUrl: string | null =
          (typeof socialMedia?.instagram === 'string' ? socialMedia.instagram : null) ??
          (typeof item.instagramUrl === 'string' ? item.instagramUrl : null);
        const facebookUrl: string | null =
          (typeof socialMedia?.facebook === 'string' ? socialMedia.facebook : null) ??
          (typeof item.facebookUrl === 'string' ? item.facebookUrl : null);
        const linkedinUrl: string | null =
          (typeof socialMedia?.linkedin === 'string' ? socialMedia.linkedin : null) ??
          (typeof item.linkedinUrl === 'string' ? item.linkedinUrl : null);

        const primaryEmail: string | null = rawEmails[0] ?? null;
        const rawPhone = typeof item.phone === 'string' ? item.phone : '';

        return {
          name: item.title as string,
          address: item.address as string,
          phone: rawPhone,
          email: primaryEmail,
          emails: rawEmails.length > 0 ? rawEmails : null,
          instagram_url: instagramUrl,
          facebook_url: facebookUrl,
          linkedin_url: linkedinUrl,
          website: (item.website as string | null) ?? null,
          rating: Number(item.totalScore) || 0,
          maps_url: (item.url as string | null) ?? null,
          business_type: bType,
          category: (item.category as string | null) ?? (item.categoryName as string | null) ?? null,
          reviews_count: Number(item.reviewsCount) || 0,
          permanently_closed: false,
          is_claimed: typeof item.claimed === 'boolean' ? item.claimed : null,
          price_level: (item.priceLevel as string | null) ?? null,
          opening_hours: (item.openingHours as Record<string, string> | null) ?? null,
          review_tags: Array.isArray(item.reviewTags)
            ? (item.reviewTags as unknown[]).filter((t): t is string => typeof t === 'string')
            : null,
          last_scraped_at: now,
          status: 'new',
        };
      });

    console.log(`[Apify Webhook] Mapped ${leads.length} valid leads`);

    // ── Upsert leads to Supabase in batches ─────────────────────────────────
    const batchSize = 100;
    for (let i = 0; i < leads.length; i += batchSize) {
      const batch = leads.slice(i, i + batchSize);
      const { error } = await supabase
        .from('leads')
        .upsert(batch, { onConflict: 'name,address' });

      if (error) {
        console.error(`[Apify Webhook] Upsert error (batch ${i}):`, error.message);
      }
    }

    console.log(`[Apify Webhook] Upserted ${leads.length} leads to Supabase`);

    // ── Update pipeline_runs ────────────────────────────────────────────────
    try {
      await supabase
        .from('pipeline_runs')
        .update({ stage: 'ai', scraped_count: leads.length })
        .eq('dataset_id', datasetId);
    } catch {
      console.warn('[Apify Webhook] Could not update pipeline_runs');
    }

    // ── Trigger the AI processing stage ─────────────────────────────────────
    const host = request.headers.get('host') ?? 'clienthunter-pro.vercel.app';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    const processUrl = `${protocol}://${host}/api/pipeline/process`;

    // IMPORTANT: We must NOT fire-and-forget here.
    // Vercel kills the serverless function the instant a response is sent,
    // so any un-awaited fetch() is aborted before it completes.
    // We await just the *initiation* of the request with a short timeout
    // so Vercel keeps the function alive long enough to deliver the POST.
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10_000); // 10s to start

      const triggerRes = await fetch(processUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datasetId, variables: variables ?? {} }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      console.log(`[Apify Webhook] Process stage triggered — HTTP ${triggerRes.status}`);
    } catch (err) {
      // AbortError means we hit the 10s timeout — the process route is still
      // running on its own (maxDuration 300s). This is OK.
      const isAbort = err instanceof Error && err.name === 'AbortError';
      if (isAbort) {
        console.log('[Apify Webhook] Process stage is running (trigger timed out, that is OK)');
      } else {
        console.error('[Apify Webhook] Failed to trigger process stage:', err);
      }
    }

    return NextResponse.json({
      received: true,
      leads: leads.length,
      message: 'Leads saved, AI processing triggered',
    });
  } catch (error) {
    console.error('[Apify Webhook] Error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 },
    );
  }
}
