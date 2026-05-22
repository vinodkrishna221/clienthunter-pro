-- Pipeline runs tracking table
-- Tracks the state of each pipeline execution so the frontend can poll progress

CREATE TABLE IF NOT EXISTS pipeline_runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  apify_run_id TEXT,
  dataset_id TEXT,
  location TEXT NOT NULL,
  business_type TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'scraping',      -- scraping | ai | preview | outbound | complete
  status TEXT NOT NULL DEFAULT 'running',       -- running | done | failed
  scraped_count INT DEFAULT 0,
  scored_count INT DEFAULT 0,
  preview_count INT DEFAULT 0,
  sent_count INT DEFAULT 0,
  failed_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Auto-update the updated_at timestamp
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

-- Enable RLS (allow anon key to read/write for now)
ALTER TABLE pipeline_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all for anon" ON pipeline_runs FOR ALL USING (true) WITH CHECK (true);
