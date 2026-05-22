import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getVariable } from '@/settings/settings-manager';
import type { Credentials } from '@/settings/settings-manager';

export function getSupabase(credentials?: Credentials): SupabaseClient {
  const supabaseUrl = getVariable('SUPABASE_URL', credentials);
  const supabaseKey = getVariable('SUPABASE_KEY', credentials);

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_KEY. Please configure them in Settings.');
  }

  return createClient(supabaseUrl, supabaseKey);
}
