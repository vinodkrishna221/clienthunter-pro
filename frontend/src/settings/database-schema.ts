export const CONSOLIDATED_SCHEMA_SQL = `
-- ═══════════════════════════════════════════════════════
-- OutboundAI — Complete Database Schema
-- Run once in Supabase Dashboard → SQL Editor
-- Safe to re-run (IF NOT EXISTS everywhere)
-- ═══════════════════════════════════════════════════════

-- ── 1. LEADS TABLE (Core Pipeline) ────────────────────
CREATE TABLE IF NOT EXISTS public.leads (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    address text NOT NULL,
    phone text NOT NULL,
    website text,
    rating numeric NOT NULL,
    maps_url text,
    created_at timestamp with time zone DEFAULT now(),
    -- Scraper-enhanced fields
    business_type text,
    reviews_count integer DEFAULT 0,
    permanently_closed boolean DEFAULT false,
    last_scraped_at timestamptz DEFAULT now(),
    -- AI agent fields
    score integer CHECK (score >= 0 AND score <= 100),
    message text,
    html_template text,
    -- Preview agent fields
    preview_url text,
    -- Outbound agent fields
    sent_date timestamptz,
    email text,
    -- Pipeline state machine
    status text DEFAULT 'new' CHECK (status IN ('new','processing','scored','ready_to_send','sent','failed')),
    processed_at timestamptz,
    -- Enrichment columns
    emails text[] DEFAULT NULL,
    instagram_url text DEFAULT NULL,
    facebook_url text DEFAULT NULL,
    linkedin_url text DEFAULT NULL,
    is_claimed boolean DEFAULT NULL,
    category text DEFAULT NULL,
    price_level text DEFAULT NULL,
    opening_hours jsonb DEFAULT NULL,
    review_tags text[] DEFAULT NULL
);

-- Indexes for Leads
CREATE UNIQUE INDEX IF NOT EXISTS idx_leads_unique_name_address ON public.leads (name, address);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_score ON public.leads(score DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_leads_business_type ON public.leads(business_type);
CREATE INDEX IF NOT EXISTS idx_leads_permanently_closed ON public.leads(permanently_closed) WHERE permanently_closed = false;
CREATE INDEX IF NOT EXISTS idx_leads_last_scraped_at ON public.leads(last_scraped_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_email ON public.leads(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS leads_is_claimed_idx ON public.leads (is_claimed);
CREATE INDEX IF NOT EXISTS leads_category_idx ON public.leads (category);

-- ── 2. PIPELINE RUNS (State Tracking) ──────────────────
CREATE TABLE IF NOT EXISTS pipeline_runs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    apify_run_id TEXT,
    dataset_id TEXT,
    location TEXT NOT NULL,
    business_type TEXT NOT NULL,
    stage TEXT NOT NULL DEFAULT 'scraping',
    status TEXT NOT NULL DEFAULT 'running',
    scraped_count INT DEFAULT 0,
    scored_count INT DEFAULT 0,
    preview_count INT DEFAULT 0,
    sent_count INT DEFAULT 0,
    failed_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    completed_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Auto-update trigger for pipeline_runs
CREATE OR REPLACE FUNCTION update_pipeline_runs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pipeline_runs_updated_at ON pipeline_runs;
CREATE TRIGGER trg_pipeline_runs_updated_at
  BEFORE UPDATE ON pipeline_runs
  FOR EACH ROW
  EXECUTE FUNCTION update_pipeline_runs_updated_at();

-- Enable RLS for pipeline_runs
ALTER TABLE pipeline_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for anon" ON pipeline_runs;
CREATE POLICY "Allow all for anon" ON pipeline_runs FOR ALL USING (true) WITH CHECK (true);

-- ── 3. VOICE BACKEND TABLES (LiveKit / FastAPI) ────────
CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    service TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'booked',
    created_at TEXT NOT NULL,
    calcom_booking_uid TEXT
);

CREATE TABLE IF NOT EXISTS call_logs (
    id TEXT PRIMARY KEY,
    phone_number TEXT NOT NULL,
    lead_name TEXT,
    outcome TEXT,
    reason TEXT,
    duration_seconds INTEGER,
    timestamp TEXT NOT NULL,
    recording_url TEXT,
    notes TEXT
);

CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS error_logs (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    level TEXT NOT NULL DEFAULT 'error',
    message TEXT NOT NULL,
    detail TEXT,
    timestamp TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS campaigns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    contacts_json TEXT NOT NULL DEFAULT '[]',
    schedule_type TEXT NOT NULL DEFAULT 'once',
    schedule_time TEXT DEFAULT '09:00',
    call_delay_seconds INTEGER DEFAULT 3,
    system_prompt TEXT,
    created_at TEXT NOT NULL,
    last_run_at TEXT,
    total_dispatched INTEGER DEFAULT 0,
    total_failed INTEGER DEFAULT 0,
    agent_profile_id TEXT
);

CREATE TABLE IF NOT EXISTS contact_memory (
    id TEXT PRIMARY KEY,
    phone_number TEXT NOT NULL,
    insight TEXT NOT NULL,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_contact_memory_phone ON contact_memory (phone_number);

CREATE TABLE IF NOT EXISTS agent_profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    voice TEXT NOT NULL DEFAULT 'Aoede',
    model TEXT NOT NULL DEFAULT 'gemini-3.1-flash-live-preview',
    system_prompt TEXT,
    enabled_tools TEXT DEFAULT '[]',
    is_default INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
);

-- Disable RLS on Voice Backend Tables for MVP simplicity
ALTER TABLE appointments  DISABLE ROW LEVEL SECURITY;
ALTER TABLE call_logs     DISABLE ROW LEVEL SECURITY;
ALTER TABLE settings      DISABLE ROW LEVEL SECURITY;
ALTER TABLE error_logs    DISABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns     DISABLE ROW LEVEL SECURITY;
ALTER TABLE contact_memory DISABLE ROW LEVEL SECURITY;
ALTER TABLE agent_profiles DISABLE ROW LEVEL SECURITY;

-- ── 4. TEMPLATES TABLE (Preview Pipeline) ──────────────────
CREATE TABLE IF NOT EXISTS templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    business_types TEXT[] NOT NULL DEFAULT '{}',
    html_content TEXT NOT NULL,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_templates_business_types ON templates USING GIN (business_types);
ALTER TABLE templates DISABLE ROW LEVEL SECURITY;

-- ── 5. OUTREACH SETTINGS TABLE ─────────────────────────────
CREATE TABLE IF NOT EXISTS outreach_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now()
);
-- Disable RLS for MVP simplicity (matching other settings tables)
ALTER TABLE outreach_settings DISABLE ROW LEVEL SECURITY;

-- ═══════════════════════════════════════════════════════
-- End of Schema Definition
-- ═══════════════════════════════════════════════════════
`;
