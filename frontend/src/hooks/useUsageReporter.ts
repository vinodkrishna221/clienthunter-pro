'use client';

import { useCallback } from 'react';
import { getVariable } from '@/settings/settings-manager';

export type UsageMetric =
  | 'scrape_count'
  | 'pipeline_run_count'
  | 'call_count'
  | 'email_sent_count'
  | 'whatsapp_sent_count';

/**
 * useUsageReporter — Reports usage events to the admin dashboard.
 *
 * FIX (Bug #1): The previous implementation called `getUser()` on the Admin
 * Supabase browser client. Users authenticate on the *user-facing* Supabase
 * project, so getUser() always returned null on the admin client → silent no-op.
 *
 * FIX (Bug #2): The previous read-then-write was non-atomic (race condition).
 * The new /api/usage route calls increment_usage() RPC which is a single
 * atomic UPDATE — no race condition possible.
 *
 * NEW APPROACH:
 *  1. Read the user-facing Supabase URL + anon key from localStorage (Settings).
 *  2. POST to /api/usage (server-side route) which:
 *     a. Creates the SSR client with the user-facing project credentials
 *     b. Reads the user session from cookies (where it actually lives)
 *     c. Writes to admin Supabase using the service key (bypasses RLS)
 *     d. Uses the atomic increment_usage RPC (no race condition)
 */
export function useUsageReporter() {
  const reportUsage = useCallback(async (metric: UsageMetric, increment: number = 1) => {
    try {
      // Read user-facing Supabase credentials from localStorage.
      // These are sent as custom headers so the server-side API route can
      // build the correct SSR client to read the user's session from cookies.
      const supabaseUrl = getVariable('SUPABASE_URL');
      const supabaseAnonKey = getVariable('SUPABASE_KEY');

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      // Pass credentials as headers (safe — anon key is public-facing)
      if (supabaseUrl) headers['x-supabase-url'] = supabaseUrl;
      if (supabaseAnonKey) headers['x-supabase-anon-key'] = supabaseAnonKey;

      const response = await fetch('/api/usage', {
        method: 'POST',
        headers,
        body: JSON.stringify({ metric, increment }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        console.warn('[UsageReporter] API error:', response.status, data?.error);
      }
    } catch (error) {
      // Non-blocking — log but never throw so pipeline UI is unaffected
      console.warn('[UsageReporter] Failed to report usage:', error);
    }
  }, []);

  return { reportUsage };
}
