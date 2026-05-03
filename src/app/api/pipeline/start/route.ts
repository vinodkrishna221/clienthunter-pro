import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';

export const maxDuration = 30;

/**
 * POST /api/pipeline/start
 *
 * Called by the frontend when the user clicks "Execute Pipeline".
 * 1. Injects client-side settings into process.env
 * 2. Starts the Apify scraper ASYNCHRONOUSLY (returns immediately)
 * 3. Registers a webhook so Apify calls us back when done
 * 4. Returns 200 to the frontend instantly
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { location, businessType, variables } = body;

    if (!location || !businessType) {
      return NextResponse.json(
        { error: 'Missing location or businessType' },
        { status: 400 },
      );
    }

    // ── Inject settings from client into process.env ────────────────────────
    if (variables && typeof variables === 'object') {
      Object.entries(variables).forEach(([key, value]) => {
        if (typeof value === 'string') {
          process.env[key] = value;
        }
      });
    }

    const apiKey = process.env.APIFY_API_TOKEN;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Missing APIFY_API_TOKEN. Please configure it in Settings.' },
        { status: 400 },
      );
    }

    // ── Build the webhook URL ───────────────────────────────────────────────
    // Apify will POST to this URL when the actor run succeeds or fails.
    const host = request.headers.get('host') ?? 'clienthunter-pro.vercel.app';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    const webhookUrl = `${protocol}://${host}/api/webhooks/apify`;

    // Base64-encode the webhook config as required by Apify's API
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
          // Pass variables through so subsequent stages can use them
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

    // ── Start the Apify actor ASYNCHRONOUSLY ────────────────────────────────
    // This returns immediately with a run ID — Apify does the heavy work.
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

    // ── Create a pipeline_runs tracking row ─────────────────────────────────
    try {
      const supabase = getSupabase();
      await supabase.from('pipeline_runs').insert({
        apify_run_id: runData.id,
        dataset_id: runData.defaultDatasetId,
        location,
        business_type: businessType,
        stage: 'scraping',
        status: 'running',
      });
    } catch (dbErr) {
      // Non-fatal: if the tracking table doesn't exist yet, pipeline still works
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
