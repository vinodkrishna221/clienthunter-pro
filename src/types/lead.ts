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
}
