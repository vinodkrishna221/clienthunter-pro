'use client';

import { createBrowserClient } from '@supabase/ssr';
import { getVariable } from '@/settings/settings-manager';

export function createClientSupabaseClient() {
  const supabaseUrl = getVariable('SUPABASE_URL') || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey = getVariable('SUPABASE_KEY') || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase URL or key. Please configure them in Settings.');
  }

  return createBrowserClient(supabaseUrl, supabaseKey);
}
