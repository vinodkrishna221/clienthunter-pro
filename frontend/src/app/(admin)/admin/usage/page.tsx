export const dynamic = 'force-dynamic';
import { getAdminSupabaseService } from '@/lib/admin-supabase-server';
import { UsageClient } from './usage-client';

export default async function UsageDashboardPage() {
  // Fetch initial data server-side for fast first paint (no flash of empty state).
  // The UsageClient component will take over with Realtime updates after hydration.
  let initialUsageData: Record<string, unknown>[] = [];

  try {
    const supabase = getAdminSupabaseService();
    const { data, error } = await supabase
      .from('user_usage')
      .select('*, user_profiles(full_name, email, status)')
      .order('last_active_at', { ascending: false });

    if (error) {
      console.error('[UsageDashboardPage] Failed to fetch initial usage data:', error.message);
    } else {
      initialUsageData = data ?? [];
    }
  } catch (err) {
    console.error('[UsageDashboardPage] Supabase client error:', err);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Usage Dashboard</h1>
        <p className="text-muted-foreground mt-2">Platform-wide activity and user metrics.</p>
      </div>

      {/* Client component handles aggregate cards, charts, tables, and Realtime */}
      <UsageClient initialUsageData={initialUsageData} />
    </div>
  );
}
