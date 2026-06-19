-- Migration: Add foreign key constraint between user_usage and user_profiles
-- This enables PostgREST to automatically resolve joins in Supabase queries.

ALTER TABLE public.user_usage
ADD CONSTRAINT fk_user_usage_user_profiles
FOREIGN KEY (user_id) REFERENCES public.user_profiles(user_id)
ON DELETE CASCADE;
