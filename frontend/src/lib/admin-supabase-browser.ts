'use client';

import { createBrowserClient } from '@supabase/ssr';

export function createAdminBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY!,
    {
      auth: {
        lock: async (_name, _acquireTimeout, fn) => fn(),
      },
    }
  );
}
