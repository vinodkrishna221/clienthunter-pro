import { createServerSupabaseClient } from '@/lib/supabase/server';
import { StatsCard } from '@/components/dashboard/stats-card';
import { RecentLeads } from '@/components/dashboard/recent-leads';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Radar, Users, Send, AlertCircle, Plus } from 'lucide-react';

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient();

  const [
    { count: totalLeads },
    { count: sentLeads },
    { count: failedLeads },
    { count: pendingLeads },
    { data: recentLeads },
  ] = await Promise.all([
    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true }),
    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'sent'),
    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'failed'),
    supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .in('status', ['new', 'scored', 'ready_to_send']),
    supabase
      .from('leads')
      .select('id, name, phone, status, score, rating, business_type, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            DASHBOARD
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            SYSTEM OVERVIEW — {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
          </p>
        </div>
        <Button asChild className="font-display text-xs tracking-wider">
          <Link href="/pipeline">
            <Plus className="mr-2 h-3.5 w-3.5" />
            RUN PIPELINE
          </Link>
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="TOTAL LEADS"
          value={totalLeads ?? 0}
          icon={Users}
          description="IN DATABASE"
        />
        <StatsCard
          title="SENT"
          value={sentLeads ?? 0}
          icon={Send}
          description="MESSAGES DELIVERED"
          accentColor="text-accent"
        />
        <StatsCard
          title="FAILED"
          value={failedLeads ?? 0}
          icon={AlertCircle}
          description="REQUIRE ATTENTION"
          accentColor="text-destructive"
        />
        <StatsCard
          title="PENDING"
          value={pendingLeads ?? 0}
          icon={Radar}
          description="AWAITING ACTION"
          accentColor="text-primary"
        />
      </div>

      {/* Recent Leads Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold tracking-widest text-muted-foreground">
            RECENT TARGETS
          </h2>
          <Button variant="link" asChild className="font-mono text-xs tracking-wide">
            <Link href="/leads">VIEW ALL →</Link>
          </Button>
        </div>
        <RecentLeads leads={recentLeads ?? []} />
      </div>
    </div>
  );
}
