import type { ScrapedLead } from './types';
import { getVariable } from '@/settings/settings-manager';
import type { Credentials } from '@/settings/settings-manager';

export class ScraperError extends Error {
  code: 'NETWORK' | 'AUTH' | 'VALIDATION';
  constructor(message: string, code: 'NETWORK' | 'AUTH' | 'VALIDATION') {
    super(message);
    this.name = 'ScraperError';
    this.code = code;
  }
}

/**
 * Normalise a raw phone string to E.164 format for WhatsApp delivery.
 * Strips all non-digit characters, then prefixes +91 for India if there is
 * no existing country code (10-digit numbers).  Numbers that already start
 * with a country code are left untouched after stripping formatting chars.
 */
export function normalisePhoneE164(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;           // Indian local
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.startsWith('+')) return raw.replace(/[^\d+]/g, '');
  return `+${digits}`;  // best-effort for other formats
}

/**
 * Calls Apify Google Maps scraper endpoint and returns an array of ScrapedLead
 * objects.  Uses the stable actor ID `nwua9Gu5YrADL7ZDj` and the correct
 * Apify input schema field names per the official docs.
 *
 * @param location e.g. "Hyderabad"
 * @param businessType e.g. "interior designer"
 */
export async function fetchLeads(location: string, businessType: string, credentials?: Credentials): Promise<ScrapedLead[]> {
  const apiKey = getVariable('APIFY_API_TOKEN', credentials);
  if (!apiKey) {
    throw new ScraperError('Missing APIFY_API_TOKEN. Please configure it in Settings.', 'AUTH');
  }

  // ✅ FIX 1.1: Use stable actor ID instead of slug (can diverge on updates)
  const baseUrl = 'https://api.apify.com/v2/acts/nwua9Gu5YrADL7ZDj/run-sync-get-dataset-items';
  const url = `${baseUrl}?token=${apiKey}`;

  const body = JSON.stringify({
    // ✅ FIX 1.2: searchStringsArray (array) — official API field, not searchString
    searchStringsArray: [businessType],
    locationQuery: location,
    // ✅ FIX 1.3: maxCrawledPlacesPerSearch — correct field name per docs
    maxCrawledPlacesPerSearch: 100,
    // ✅ FIX 1.4: scrapeContacts — actual flag to unlock email enrichment
    scrapeContacts: true,
    scrapeSocialMediaProfiles: {
      facebooks: true,
      instagrams: true,
      youtubes: true,
      tiktoks: true,
      twitters: true
    },
    maximumLeadsEnrichmentRecords: 10,
    // Skip closed businesses at the API level (more reliable than client-side)
    skipClosedPlaces: true,
    // Force English results to prevent garbled data
    language: 'en',
    // Only return businesses WITHOUT a website — our ideal prospects
    website: 'withoutWebsite',
    // Minimum 3-star rating to filter low-quality leads
    placeMinimumStars: 'three',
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

  const leads: ScrapedLead[] = data
    .filter((item: Record<string, unknown>) => {
      // Skip items with missing required fields
      if (!item.title || !item.address) return false;
      // Skip permanently closed businesses (skipClosedPlaces=true handles this at API level
      // but we defensively guard here too using the CORRECT status value)
      if (item.permanentlyClosed === true) return false;
      // ✅ FIX 1.5: correct status string; 'CLOSED' never matches — use 'PERMANENTLY_CLOSED'
      if (item.businessStatus === 'PERMANENTLY_CLOSED') return false;
      return true;
    })
    .map((item: Record<string, unknown>) => {
      // ── Extract emails from scrapeContacts output ──────────────────────────
      const rawEmails: string[] = [];
      if (Array.isArray(item.emails)) {
        for (const e of item.emails) {
          if (typeof e === 'string') rawEmails.push(e);
          else if (e && typeof e === 'object' && 'email' in e && typeof (e as Record<string, unknown>).email === 'string') {
            rawEmails.push((e as Record<string, unknown>).email as string);
          }
        }
      }

      // ── Extract social media profiles ──────────────────────────────────────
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

      // ── Primary email for outbound (first valid address from emails[]) ─────
      const primaryEmail: string | null = rawEmails[0] ?? null;

      // ── Phone normalisation ────────────────────────────────────────────────
      const rawPhone = typeof item.phone === 'string' ? item.phone : '';

      return {
        name: item.title,
        address: item.address,
        phone: rawPhone,
        email: primaryEmail,
        // ✅ FIX emails/social are now mapped from API response
        emails: rawEmails.length > 0 ? rawEmails : null,
        instagram_url: instagramUrl,
        facebook_url: facebookUrl,
        linkedin_url: linkedinUrl,
        website: (item.website as string | null) ?? null,
        rating: Number(item.totalScore) || 0,
        maps_url: (item.url as string | null) ?? null,
        business_type: businessType,
        category: (item.category as string | null) ?? (item.categoryName as string | null) ?? null,
        reviews_count: Number(item.reviewsCount) || 0,
        permanently_closed: false,   // already filtered above
        is_claimed: typeof item.claimed === 'boolean' ? item.claimed : null,
        price_level: (item.priceLevel as string | null) ?? null,
        opening_hours: (item.openingHours as Record<string, string> | null) ?? null,
        review_tags: Array.isArray(item.reviewTags)
          ? (item.reviewTags as unknown[]).filter((t): t is string => typeof t === 'string')
          : null,
        last_scraped_at: now,
      } as ScrapedLead;
    });

  return leads;
}
