-- Migration: Add enrichment columns to leads table
-- Run this in Supabase Dashboard → SQL Editor

ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS emails       TEXT[]   DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS instagram_url TEXT    DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS facebook_url  TEXT    DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS linkedin_url  TEXT    DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS is_claimed    BOOLEAN DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS category      TEXT    DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS price_level   TEXT    DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS opening_hours JSONB   DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS review_tags   TEXT[]  DEFAULT NULL;

-- Add index on is_claimed to speed up filtering unclaimed listings
CREATE INDEX IF NOT EXISTS leads_is_claimed_idx ON leads (is_claimed);

-- Add index on category for filtering by niche
CREATE INDEX IF NOT EXISTS leads_category_idx ON leads (category);
