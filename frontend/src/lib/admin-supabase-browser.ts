'use client';

import { createBrowserClient } from '@supabase/ssr';

let cachedAdminClient: ReturnType<typeof createBrowserClient> | null = null;

export function createAdminBrowserClient() {
  if (cachedAdminClient) {
    return cachedAdminClient;
  }

  const url = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_ADMIN_SUPABASE_URL or NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY. Check your .env.local file.'
    );
  }

  cachedAdminClient = createBrowserClient(url, key);

  return cachedAdminClient;
}

