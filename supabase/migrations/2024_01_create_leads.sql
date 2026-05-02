-- Create leads table for storing scraped business data
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  phone text not null,
  website text,
  rating numeric not null,
  maps_url text,
  created_at timestamp with time zone default now()
);

-- Create unique index for upsert conflict target
create unique index if not exists idx_leads_name_address 
  on public.leads (name, address);

-- Add comment for documentation
comment on table public.leads is 'Stores business leads scraped from Google Maps via Apify';
