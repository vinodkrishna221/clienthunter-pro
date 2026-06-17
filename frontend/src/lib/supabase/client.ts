'use client';

import { createBrowserClient } from '@supabase/ssr';
import { getVariable } from '@/settings/settings-manager';

let cachedClient: ReturnType<typeof createBrowserClient> | null = null;
let cachedUrl: string | null = null;
let cachedKey: string | null = null;

export function createClientSupabaseClient() {
  const supabaseUrl = getVariable('SUPABASE_URL');
  const supabaseKey = getVariable('SUPABASE_KEY');

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase URL or key. Please configure them in Settings.');
  }

  if (cachedClient && cachedUrl === supabaseUrl && cachedKey === supabaseKey) {
    return cachedClient;
  }

  cachedUrl = supabaseUrl;
  cachedKey = supabaseKey;
  cachedClient = createBrowserClient(supabaseUrl, supabaseKey, {
    isSingleton: false,
    auth: {
      /**
       * Replace default navigator.locks to prevent orphaned Web Locks API
       * deadlocks on page refresh/reload.
       */
      lock: async (_name, _acquireTimeout, fn) => fn(),
    },
  });

  return cachedClient;
}
