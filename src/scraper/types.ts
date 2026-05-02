export interface Lead {
  id?: string; // Supabase generated uuid
  name: string;
  address: string;
  phone: string;
  website?: string;
  rating: number;
  mapsUrl?: string; // Google Maps URL of the place (maps to Apify's `url` field)
  businessType: string; // From CLI --type argument, stored in DB
  reviewsCount: number; // From Apify reviewsCount
  permanentlyClosed: boolean; // From Apify permanentlyClosed
  lastScrapedAt: string; // ISO timestamp for staleness tracking
}
