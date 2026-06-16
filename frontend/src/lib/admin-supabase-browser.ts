'use client';

import { createBrowserClient } from '@supabase/ssr';

export function createAdminBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY!,
    {
      auth: {
        /**
         * Replace the default navigator.locks implementation with a
         * passthrough function. This eliminates the Web Locks API deadlock
         * that occurs when concurrent async calls race on component mount.
         * Safe for a single-tab admin dashboard — no cross-tab coordination needed.
         */
        lock: async (_name, _acquireTimeout, fn) => fn(),
      },
    }
  );
}
