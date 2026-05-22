-- Add maps_url column to leads table if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'leads' AND column_name = 'maps_url'
  ) THEN
    ALTER TABLE public.leads ADD COLUMN maps_url text;
  END IF;
END
$$;
