import type { Lead } from './types';
import { getVariable } from '@/settings/settings-manager';

export class ScraperError extends Error {
  code: 'NETWORK' | 'AUTH' | 'VALIDATION';
  constructor(message: string, code: 'NETWORK' | 'AUTH' | 'VALIDATION') {
    super(message);
    this.name = 'ScraperError';
    this.code = code;
  }
}

/**
 * Calls Apify Google Maps scraper endpoint and returns an array of Lead objects.
 * Filters out closed businesses before returning.
 * @param location e.g. "Hyderabad"
 * @param businessType e.g. "interior designer"
 */
export async function fetchLeads(location: string, businessType: string): Promise<Lead[]> {
  const apiKey = getVariable('APIFY_API_TOKEN');
  if (!apiKey) {
    throw new ScraperError('Missing APIFY_API_TOKEN. Please configure it in Settings.', 'AUTH');
  }

  const baseUrl = 'https://api.apify.com/v2/acts/compass~crawler-google-places/run-sync-get-dataset-items';
  const url = `${baseUrl}?token=${apiKey}`;

  const body = JSON.stringify({
    searchString: `${businessType} in ${location}`,
    maxItems: 100
  });

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body
    });
  } catch (e) {
    throw new ScraperError(`Network error: ${(e as Error).message}`, 'NETWORK');
  }

  if (!response.ok) {
    const text = await response.text();
    throw new ScraperError(`API error ${response.status}: ${text}`, 'NETWORK');
  }

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new ScraperError('Invalid response format: expected array of results', 'VALIDATION');
  }

  const now = new Date().toISOString();

  const leads: Lead[] = data
    .filter((item: Record<string, unknown>) => {
      // Skip items with missing required fields
      if (!item.title || !item.address) return false;
      // Skip permanently closed businesses
      if (item.permanentlyClosed === true) return false;
      if (item.businessStatus === 'CLOSED') return false;
      return true;
    })
    .map((item: Record<string, unknown>) => {
      return {
        name: item.title,
        address: item.address,
        phone: item.phone ?? '',
        website: item.website ?? undefined,
        rating: Number(item.totalScore) || 0,
        mapsUrl: item.url ?? undefined,
        businessType: businessType, // From CLI argument
        reviewsCount: Number(item.reviewsCount) || 0,
        permanentlyClosed: false, // Already filtered above, but stored for DB consistency
        lastScrapedAt: now,
      } as Lead;
    });

  return leads;
}
