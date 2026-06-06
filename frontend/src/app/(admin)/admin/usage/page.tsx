export const dynamic = 'force-dynamic';
import { getAdminSupabaseService } from '@/lib/admin-supabase-server';
import { UsageClient } from './usage-client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default async function UsageDashboardPage() {
  const supabase = getAdminSupabaseService();

  // Fetch all usage data
  const { data: usageData } = await supabase
    .from('user_usage')
    .select('*, user_profiles(full_name, email, status)')
    .order('last_active_at', { ascending: false });

  const validUsage = usageData || [];

  // Calculate aggregates
  const aggregate = validUsage.reduce(
    (acc, curr) => ({
      scrape_count: acc.scrape_count + (curr.scrape_count || 0),
      pipeline_run_count: acc.pipeline_run_count + (curr.pipeline_run_count || 0),
      call_count: acc.call_count + (curr.call_count || 0),
      email_sent_count: acc.email_sent_count + (curr.email_sent_count || 0),
      whatsapp_sent_count: acc.whatsapp_sent_count + (curr.whatsapp_sent_count || 0),
    }),
    { scrape_count: 0, pipeline_run_count: 0, call_count: 0, email_sent_count: 0, whatsapp_sent_count: 0 }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Usage Dashboard</h1>
        <p className="text-muted-foreground mt-2">Platform-wide activity and user metrics.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Scrapes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{aggregate.scrape_count.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pipelines</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{aggregate.pipeline_run_count.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Calls</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{aggregate.call_count.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Emails</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{aggregate.email_sent_count.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">WhatsApp</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{aggregate.whatsapp_sent_count.toLocaleString()}</div>
          </CardContent>
        </Card>
      </div>

      <UsageClient usageData={validUsage} />
    </div>
  );
}
