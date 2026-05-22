export type LeadStatus = 'new' | 'processing' | 'scored' | 'ready_to_send' | 'sent' | 'failed';

export interface Lead {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string | null;
  website: string | null;
  rating: number;
  maps_url: string | null;
  created_at: string;
  business_type: string | null;
  reviews_count: number;
  permanently_closed: boolean;
  last_scraped_at: string | null;
  score: number | null;
  message: string | null;
  html_template: string | null;
  preview_url: string | null;
  sent_date: string | null;
  status: LeadStatus;
  processed_at: string | null;

  // ── Enrichment fields from Apify scrapeContacts / scrapeSocialMediaProfiles ──
  /** Array of email addresses found on the company website */
  emails: string[] | null;
  /** Instagram profile URL */
  instagram_url: string | null;
  /** Facebook page URL */
  facebook_url: string | null;
  /** LinkedIn profile URL */
  linkedin_url: string | null;
  /** Whether the Google Business listing is claimed by the owner */
  is_claimed: boolean | null;
  /** Primary Google Maps category (more granular than business_type) */
  category: string | null;
  /** Price level indicator: $, $$, $$$, $$$$ */
  price_level: string | null;
  /** Serialised opening hours object from the API */
  opening_hours: Record<string, string> | null;
  /** Review keyword signals extracted from the scraper */
  review_tags: string[] | null;
}
