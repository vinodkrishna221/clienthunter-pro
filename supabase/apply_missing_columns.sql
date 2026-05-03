-- Consolidated missing columns and indexes
-- Run this in your Supabase SQL Editor to fix the 400 Bad Request errors

-- Scraper-enhanced fields
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS business_type text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS reviews_count integer DEFAULT 0;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS permanently_closed boolean DEFAULT false;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS last_scraped_at timestamptz DEFAULT now();

-- AI agent fields
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS score integer CHECK (score >= 0 AND score <= 100);
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS message text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS html_template text;

-- Preview agent fields
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS preview_url text;

-- Outbound agent fields
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS sent_date timestamptz;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS email text;

-- Pipeline state machine
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS status text DEFAULT 'new' CHECK (status IN ('new','processing','scored','ready_to_send','sent','failed'));
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS processed_at timestamptz;

-- Indexes for query performance
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_score ON public.leads(score DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_leads_business_type ON public.leads(business_type);
CREATE INDEX IF NOT EXISTS idx_leads_permanently_closed ON public.leads(permanently_closed) WHERE permanently_closed = false;
CREATE INDEX IF NOT EXISTS idx_leads_last_scraped_at ON public.leads(last_scraped_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_email ON public.leads(email) WHERE email IS NOT NULL;

-- Comments for documentation
COMMENT ON COLUMN public.leads.business_type IS 'Business type/category passed to scraper (e.g. interior designer)';
COMMENT ON COLUMN public.leads.reviews_count IS 'Number of Google reviews from Apify';
COMMENT ON COLUMN public.leads.permanently_closed IS 'Filtered out during scrape; true means skip AI processing';
COMMENT ON COLUMN public.leads.score IS 'AI-generated lead quality score 0-100';
COMMENT ON COLUMN public.leads.message IS 'AI-generated personalized outreach message';
COMMENT ON COLUMN public.leads.html_template IS 'Filled HTML template from src/preview/template.html';
COMMENT ON COLUMN public.leads.preview_url IS 'URL to preview app or stored template';
COMMENT ON COLUMN public.leads.status IS 'Pipeline state: new → processing → scored → ready_to_send → sent';
COMMENT ON COLUMN public.leads.processed_at IS 'Timestamp when AI processing started (for stale recovery)';
COMMENT ON COLUMN public.leads.sent_date IS 'Timestamp when outbound message was sent';
COMMENT ON COLUMN public.leads.last_scraped_at IS 'Last time this lead was updated by scraper';
COMMENT ON COLUMN public.leads.email IS 'Business email address for outbound delivery (scraped or manually added)';
