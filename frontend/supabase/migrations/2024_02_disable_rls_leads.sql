-- Disable Row Level Security on leads table for MVP backend access
alter table public.leads disable row level security;

-- Alternatively, if you want to keep RLS enabled, use this instead:
-- create policy "Allow all operations for anon key"
--   on public.leads
--   for all
--   to anon
--   using (true)
--   with check (true);
