import { fetchLeads, ScraperError } from './client';
import { getSupabase } from '@/lib/supabase';
import type { Lead } from './types';
import { getVariable } from '@/settings/settings-manager';

export async function runScrape(opts: { location: string; type: string }): Promise<Lead[]> {
  const leads = await fetchLeads(opts.location, opts.type);
  console.log(`Fetched ${leads.length} leads from Apify (after filtering closed)`);

  const batchSize = Number(getVariable('SCRAPER_BATCH_SIZE')) || 100;

  for (let i = 0; i < leads.length; i += batchSize) {
    const batch = leads.slice(i, i + batchSize);
    // Map camelCase to snake_case for Supabase columns
    const mappedBatch = batch.map((lead) => {
      const { mapsUrl, businessType, reviewsCount, permanentlyClosed, lastScrapedAt, ...rest } = lead;
      return {
        ...rest,
        maps_url: mapsUrl,
        business_type: businessType,
        reviews_count: reviewsCount,
        permanently_closed: permanentlyClosed,
        last_scraped_at: lastScrapedAt,
        status: 'new', // Explicitly set for clarity
      };
    });

    try {
      const { error } = await getSupabase()
        .from('leads')
        .upsert(mappedBatch, {
          onConflict: 'name,address'
        });

      if (error) {
        throw new ScraperError(`Supabase upsert failed: ${error.message}`, 'NETWORK');
      }
    } catch (err) {
      if (err instanceof ScraperError) throw err;
      throw new ScraperError(`Unexpected upsert error: ${(err as Error).message}`, 'NETWORK');
    }
  }
  return leads;
}
