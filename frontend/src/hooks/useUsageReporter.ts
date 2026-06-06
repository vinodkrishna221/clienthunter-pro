'use client';

import { useCallback } from 'react';
import { createAdminBrowserClient } from '@/lib/admin-supabase-browser';

type UsageMetric =
  | 'scrape_count'
  | 'pipeline_run_count'
  | 'call_count'
  | 'email_sent_count'
  | 'whatsapp_sent_count';

export function useUsageReporter() {
  const reportUsage = useCallback(async (metric: UsageMetric, increment: number = 1) => {
    try {
      const supabase = createAdminBrowserClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) return; // Not authenticated — skip silently

      // Upsert: increment the counter and update last_active_at
      // Uses a Supabase RPC function for atomic increment
      await supabase.rpc('increment_usage', {
        p_user_id: user.id,
        p_metric: metric,
        p_increment: increment,
      });
    } catch (error) {
      // Non-blocking: log but don't throw
      console.warn('[UsageReporter] Failed to report usage:', error);
    }
  }, []);

  return { reportUsage };
}
