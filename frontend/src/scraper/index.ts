import { fetchLeads, ScraperError } from './client';
import { getSupabase } from '@/lib/supabase';
import type { ScrapedLead } from './types';
import { getVariable } from '@/settings/settings-manager';
import type { Credentials } from '@/settings/settings-manager';

export async function runScrape(opts: { location: string; type: string }, credentials?: Credentials): Promise<ScrapedLead[]> {
  const leads = await fetchLeads(opts.location, opts.type, credentials);
  console.log(`Fetched ${leads.length} leads from Apify (after filtering closed)`);

  const batchSize = Number(getVariable('SCRAPER_BATCH_SIZE', credentials)) || 100;

  for (let i = 0; i < leads.length; i += batchSize) {
    const batch = leads.slice(i, i + batchSize);
    
    // Inject initial status for new leads
    const mappedBatch = batch.map((lead) => ({
      ...lead,
      status: 'new',
    }));

    try {
      const { error } = await getSupabase(credentials)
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
