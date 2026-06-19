-- ═══════════════════════════════════════════════════════════════════════
-- Migration: increment_usage atomic RPC + user_usage table bootstrap
-- Deploy: Run in Admin Supabase SQL Editor → "Run" button
-- ═══════════════════════════════════════════════════════════════════════

-- 1. Ensure the user_usage table exists with all required columns
CREATE TABLE IF NOT EXISTS public.user_usage (
  id                 UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID        NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  scrape_count       INT         NOT NULL DEFAULT 0,
  pipeline_run_count INT         NOT NULL DEFAULT 0,
  call_count         INT         NOT NULL DEFAULT 0,
  email_sent_count   INT         NOT NULL DEFAULT 0,
  whatsapp_sent_count INT        NOT NULL DEFAULT 0,
  last_active_at     TIMESTAMPTZ DEFAULT now(),
  created_at         TIMESTAMPTZ DEFAULT now()
);

-- 2. Atomic increment function — prevents race conditions
--    Called via: supabase.rpc('increment_usage', { p_user_id, p_metric, p_increment })
CREATE OR REPLACE FUNCTION public.increment_usage(
  p_user_id   UUID,
  p_metric    TEXT,
  p_increment INTEGER DEFAULT 1
)
RETURNS VOID AS $$
BEGIN
  -- Validate metric to prevent SQL injection via dynamic column name
  IF p_metric NOT IN (
    'scrape_count',
    'pipeline_run_count',
    'call_count',
    'email_sent_count',
    'whatsapp_sent_count'
  ) THEN
    RAISE EXCEPTION 'Invalid metric: %', p_metric;
  END IF;

  -- Upsert: create row if not exists
  INSERT INTO public.user_usage (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  -- Atomic increment — single UPDATE, no read-then-write race
  EXECUTE format(
    'UPDATE public.user_usage SET %I = %I + $1, last_active_at = now() WHERE user_id = $2',
    p_metric, p_metric
  ) USING p_increment, p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Grant execute to service_role (used by the Next.js API route)
GRANT EXECUTE ON FUNCTION public.increment_usage(UUID, TEXT, INTEGER) TO service_role;

-- 4. Grant execute to anon/authenticated if you ever want client-side RPC
-- GRANT EXECUTE ON FUNCTION public.increment_usage(UUID, TEXT, INTEGER) TO authenticated;

-- 5. Verify the function was created
SELECT
  routine_name,
  routine_type,
  security_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'increment_usage';
