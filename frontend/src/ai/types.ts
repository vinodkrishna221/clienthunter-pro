import type { Lead } from '@/types/lead';
export type { Lead };

export interface ScoringInput {
  name: string;
  businessType: string | null;
  rating: number;
  reviewsCount: number;
  hasWebsite: boolean;
  address: string;
  // ── Enrichment signals (improve scoring accuracy) ──────────────────────────
  /** True when at least one email was scraped via scrapeContacts */
  hasEmail: boolean;
  /** True when a phone number is available */
  hasPhone: boolean;
  /** True when an Instagram profile was found */
  hasInstagram: boolean;
  /** True when a Facebook page was found */
  hasFacebook: boolean;
  /** True when the Google listing is NOT claimed (owner less digitally engaged) */
  isUnclaimed: boolean;
  /** Price level bracket: "$" | "$$" | "$$$" | "$$$$" | null */
  priceLevel: string | null;
  /** Primary Maps category (more granular than businessType) */
  category: string | null;
}

export interface ScoringOutput {
  /** AI-generated personalized outreach message */
  message: string;
}

export class AIError extends Error {
  code: 'NETWORK' | 'AUTH' | 'VALIDATION' | 'MALFORMED_RESPONSE';
  constructor(message: string, code: 'NETWORK' | 'AUTH' | 'VALIDATION' | 'MALFORMED_RESPONSE') {
    super(message);
    this.name = 'AIError';
    this.code = code;
  }
}
