import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import type { Credentials } from '@/settings/settings-manager';

export const maxDuration = 30;
export const dynamic = 'force-dynamic';

/**
 * POST /api/pipeline/start
 *
 * Called by the frontend when the user clicks "Execute Pipeline".
 *
 * Two modes:
 *   skipScrape=false (default): starts Apify, registers webhook, returns immediately.
 *   skipScrape=true: skips Apify entirely and directly triggers /api/pipeline/process
 *                    on the already-existing leads in Supabase.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { location, businessType, variables, skipScrape } = body;

    if (!location || !businessType) {
      return NextResponse.json(
        { error: 'Missing location or businessType' },
        { status: 400 },
      );
    }

    // ── Build isolated credentials from client-sent variables ────────────
    const credentials: Credentials = (variables && typeof variables === 'object')
      ? variables as Credentials
      : {};

    const host = request.headers.get('host') ?? 'clienthunter-pro.vercel.app';
    const protocol = host.includes('localhost') ? 'http' : 'https';

    // ════════════════════════════════════════════════════════════════════════
    // SKIP-SCRAPE MODE: reuse existing leads, jump straight to AI → preview → outbound
    // ════════════════════════════════════════════════════════════════════════
    if (skipScrape === true) {
      console.log(`[Pipeline Start] Skip-scrape mode for "${businessType}" in "${location}"`);

      // Generate a synthetic run ID so the frontend can poll pipeline_runs
      const fakeRunId = `skip-${Date.now()}`;

      const supabase = getSupabase(credentials);
      try {
        await supabase.from('pipeline_runs').insert({
          apify_run_id: fakeRunId,
          dataset_id: fakeRunId,
          location,
          business_type: businessType,
          stage: 'ai',
          status: 'running',
        });
      } catch (dbErr) {
        console.warn('[Pipeline Start] Could not insert pipeline_runs row:', dbErr);
      }

      // Reset 'scored' leads back to 'new' so scoring re-evaluates them,
      // but leave 'sent' leads untouched.
      await supabase
        .from('leads')
        .update({ status: 'new' })
        .eq('status', 'scored')
        .ilike('business_type', `%${businessType}%`);

      // Trigger the process route directly (scoring → AI → preview → outbound)
      const processUrl = `${protocol}://${host}/api/pipeline/process`;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10_000);

        const triggerRes = await fetch(processUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ datasetId: fakeRunId, variables: variables ?? {} }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        console.log(`[Pipeline Start] Process stage triggered — HTTP ${triggerRes.status}`);
      } catch (err) {
        const isAbort = err instanceof Error && err.name === 'AbortError';
        if (isAbort) {
          console.log('[Pipeline Start] Process stage is running (trigger timed out, that is OK)');
        } else {
          console.error('[Pipeline Start] Failed to trigger process stage:', err);
        }
      }

      return NextResponse.json({
        success: true,
        message: 'Skip-scrape mode — processing existing leads',
        runId: fakeRunId,
        skipScrape: true,
      });
    }

    // ════════════════════════════════════════════════════════════════════════
    // NORMAL MODE: start Apify scraper
    // ════════════════════════════════════════════════════════════════════════
    const apiKey = credentials['APIFY_API_TOKEN'];
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Missing APIFY_API_TOKEN. Please configure it in Settings.' },
        { status: 400 },
      );
    }

    // ── Build the webhook URL ───────────────────────────────────────────────
    const webhookUrl = `${protocol}://${host}/api/webhooks/apify`;

    const webhookConfig = [
      {
        eventTypes: ['ACTOR.RUN.SUCCEEDED'],
        requestUrl: webhookUrl,
        shouldInterpolateStrings: true,
        payloadTemplate: JSON.stringify({
          runId: '{{resource.id}}',
          datasetId: '{{resource.defaultDatasetId}}',
          status: '{{resource.status}}',
          businessType,
          location,
          variables: variables ?? {},
        }),
      },
      {
        eventTypes: ['ACTOR.RUN.FAILED', 'ACTOR.RUN.TIMED_OUT', 'ACTOR.RUN.ABORTED'],
        requestUrl: webhookUrl,
        shouldInterpolateStrings: true,
        payloadTemplate: JSON.stringify({
          runId: '{{resource.id}}',
          datasetId: '{{resource.defaultDatasetId}}',
          status: '{{resource.status}}',
          businessType,
          location,
          variables: variables ?? {},
        }),
      },
    ];
    const webhooksParam = Buffer.from(JSON.stringify(webhookConfig)).toString('base64');

    const actorId = 'nwua9Gu5YrADL7ZDj';
    const apifyUrl = `https://api.apify.com/v2/acts/${actorId}/runs?token=${apiKey}&webhooks=${webhooksParam}`;

    const apifyBody = JSON.stringify({
      searchStringsArray: [businessType],
      locationQuery: location,
      maxCrawledPlacesPerSearch: 100,
      scrapeContacts: true,
      scrapeSocialMediaProfiles: {
        facebooks: true,
        instagrams: true,
        youtubes: true,
        tiktoks: true,
        twitters: true
      },
      maximumLeadsEnrichmentRecords: 10,
      skipClosedPlaces: true,
      language: 'en',
      website: 'withoutWebsite',
      placeMinimumStars: 'three',
    });

    const apifyResponse = await fetch(apifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: apifyBody,
    });

    if (!apifyResponse.ok) {
      const text = await apifyResponse.text();
      console.error('[Pipeline Start] Apify error:', text);
      return NextResponse.json(
        { error: `Apify API error ${apifyResponse.status}: ${text}` },
        { status: 502 },
      );
    }

    const runData = await apifyResponse.json() as { id: string; defaultDatasetId: string };
    console.log(`[Pipeline Start] Apify run started: ${runData.id}`);

    try {
      const supabase = getSupabase(credentials);
      await supabase.from('pipeline_runs').insert({
        apify_run_id: runData.id,
        dataset_id: runData.defaultDatasetId,
        location,
        business_type: businessType,
        stage: 'scraping',
        status: 'running',
      });
    } catch (dbErr) {
      console.warn('[Pipeline Start] Could not insert pipeline_runs row:', dbErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Pipeline initiated — Apify scraper is running',
      runId: runData.id,
      datasetId: runData.defaultDatasetId,
    });
  } catch (error) {
    console.error('[Pipeline Start] Error:', error);
    return NextResponse.json(
      { error: 'Failed to start pipeline' },
      { status: 500 },
    );
  }
}
