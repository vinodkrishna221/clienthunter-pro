-- Add email column for outbound agent
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS email text;

-- Add comment for documentation
COMMENT ON COLUMN public.leads.email IS 'Business email address for outbound delivery (scraped or manually added)';

-- Index for potential email lookups
CREATE INDEX IF NOT EXISTS idx_leads_email ON public.leads(email) WHERE email IS NOT NULL;
