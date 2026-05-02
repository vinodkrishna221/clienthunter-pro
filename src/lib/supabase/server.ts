import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getVariable } from '@/settings/settings-manager';

export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  const supabaseUrl = getVariable('SUPABASE_URL');
  const supabaseKey = getVariable('SUPABASE_KEY');

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase URL or key. Please configure them in Settings.');
  }

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing sessions.
        }
      },
    },
  });
}
