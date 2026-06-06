import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';

const ADMIN_SUPABASE_URL = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!;
const ADMIN_SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY!;

if (!ADMIN_SUPABASE_URL || !ADMIN_SUPABASE_ANON_KEY) {
  throw new Error(
    'Missing NEXT_PUBLIC_ADMIN_SUPABASE_URL or NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY. ' +
    'Check your .env.local file.'
  );
}

// Singleton client for the Admin Supabase project
let adminClient: SupabaseClient | null = null;

export function getAdminSupabase(): SupabaseClient {
  if (!adminClient) {
    adminClient = createClient(ADMIN_SUPABASE_URL, ADMIN_SUPABASE_ANON_KEY);
  }
  return adminClient;
}
