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

      // Step 1: Ensure a user_usage row exists for this user (no-op if it already does)
      await supabase
        .from('user_usage')
        .upsert({ user_id: user.id }, { onConflict: 'user_id', ignoreDuplicates: true });

      // Step 2: Read the current counter value
      const { data: current } = await supabase
        .from('user_usage')
        .select(metric)
        .eq('user_id', user.id)
        .single();

      const currentValue = (current?.[metric] as number) || 0;

      // Step 3: Write the incremented value + update last_active_at
      await supabase
        .from('user_usage')
        .update({
          [metric]: currentValue + increment,
          last_active_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);
    } catch (error) {
      // Non-blocking: log but don't throw
      console.warn('[UsageReporter] Failed to report usage:', error);
    }
  }, []);

  return { reportUsage };
}
