-- ═══════════════════════════════════════════════════════
-- increment_usage — Atomic Usage Counter Function
-- Deploy to Admin Supabase via SQL Editor (optional)
--
-- NOTE: The frontend hook (useUsageReporter.ts) now uses
-- direct Supabase UPDATE operations instead of this RPC.
-- This file is kept as a reference for future atomic
-- increment needs (e.g., billing, rate-limiting).
-- ═══════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.increment_usage(
    p_user_id UUID,
    p_metric TEXT,
    p_increment INTEGER DEFAULT 1
)
RETURNS VOID AS $$
BEGIN
    -- Upsert: create row if not exists, then increment
    INSERT INTO public.user_usage (user_id)
    VALUES (p_user_id)
    ON CONFLICT (user_id) DO NOTHING;

    -- Dynamic column update based on metric name
    EXECUTE format(
        'UPDATE public.user_usage SET %I = %I + $1, last_active_at = now() WHERE user_id = $2',
        p_metric, p_metric
    ) USING p_increment, p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
