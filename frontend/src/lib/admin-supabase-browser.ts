'use client';

import { createBrowserClient } from '@supabase/ssr';

let cachedAdminClient: ReturnType<typeof createBrowserClient> | null = null;

export function createAdminBrowserClient() {
  if (cachedAdminClient) {
    return cachedAdminClient;
  }

  cachedAdminClient = createBrowserClient(
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY!,
    {
      auth: {
        /**
         * Replace the default navigator.locks implementation with a
         * passthrough function. This eliminates the Web Locks API deadlock
         * that occurs when concurrent async calls race on component mount.
         */
        lock: async (_name, _acquireTimeout, fn) => fn(),
      },
    }
  );

  return cachedAdminClient;
}

