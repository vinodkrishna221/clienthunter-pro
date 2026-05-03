import type { Lead } from '@/types/lead';

/**
 * ScrapedLead is the shape returned from the Apify scraper before it gets
 * persisted to Supabase. It includes all enrichment fields from the API but
 * omits DB-generated / pipeline fields that are only set later.
 */
export type ScrapedLead = Omit<
  Lead,
  | 'id'
  | 'created_at'
  | 'score'
  | 'message'
  | 'html_template'
  | 'preview_url'
  | 'sent_date'
  | 'status'
  | 'processed_at'
>;
