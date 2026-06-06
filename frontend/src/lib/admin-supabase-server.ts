import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';

const ADMIN_SUPABASE_URL = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!;
const ADMIN_SUPABASE_SERVICE_KEY = process.env.ADMIN_SUPABASE_SERVICE_KEY!;

let serviceClient: SupabaseClient | null = null;

export function getAdminSupabaseService(): SupabaseClient {
  if (!serviceClient) {
    if (!ADMIN_SUPABASE_URL || !ADMIN_SUPABASE_SERVICE_KEY) {
      throw new Error(
        'Missing Admin Supabase service credentials. Check your .env.local file.'
      );
    }
    serviceClient = createClient(ADMIN_SUPABASE_URL, ADMIN_SUPABASE_SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return serviceClient;
}
