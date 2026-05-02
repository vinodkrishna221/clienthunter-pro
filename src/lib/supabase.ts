import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getVariable } from '@/settings/settings-manager';

let _supabase: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (_supabase) return _supabase;

  const supabaseUrl = getVariable('SUPABASE_URL');
  const supabaseKey = getVariable('SUPABASE_KEY');

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_KEY. Please configure them in Settings.');
  }

  _supabase = createClient(supabaseUrl, supabaseKey);
  return _supabase;
}
