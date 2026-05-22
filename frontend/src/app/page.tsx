'use client';

import { useState, useEffect } from 'react';
import { createClientSupabaseClient } from '@/lib/supabase/client';
import { StatsCard } from '@/components/dashboard/stats-card';
import { RecentLeads } from '@/components/dashboard/recent-leads';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Radar, Users, Send, AlertCircle, Plus, Phone, CalendarCheck, Clock, TrendingUp } from 'lucide-react';
import type { Lead } from '@/types/lead';
import { useVoiceStats } from '@/hooks/use-voice-stats';

interface DashboardStats {
  totalLeads: number;
  sentLeads: number;
  failedLeads: number;
  pendingLeads: number;
  recentLeads: Lead[];
}

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return `${m}m ${sec}s`;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalLeads: 0,
    sentLeads: 0,
    failedLeads: 0,
    pendingLeads: 0,
    recentLeads: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { stats: voiceStats, loading: voiceLoading, error: voiceError } = useVoiceStats();

  useEffect(() => {
    async function fetchData() {
      try {
        const supabase = createClientSupabaseClient();

        const [
          { count: totalLeads },
          { count: sentLeads },
          { count: failedLeads },
          { count: pendingLeads },
          { data: recentLeads, error: leadsError },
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
            .select('id, name, phone, status, score, rating, business_type, category, is_claimed, created_at')
            .order('created_at', { ascending: false })
            .limit(5),
        ]);

        if (leadsError) throw leadsError;

        setStats({
          totalLeads: totalLeads ?? 0,
          sentLeads: sentLeads ?? 0,
          failedLeads: failedLeads ?? 0,
          pendingLeads: pendingLeads ?? 0,
          recentLeads: (recentLeads ?? []) as Lead[],
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 space-y-6 pb-10">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
              DASHBOARD
            </h1>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 space-y-6 pb-10">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
              DASHBOARD
            </h1>
          </div>
        </div>
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <p className="font-mono text-sm text-destructive">
            Error: {error}
          </p>
        </div>
      </div>
    );
  }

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
          value={stats.totalLeads}
          icon={Users}
          description="IN DATABASE"
        />
        <StatsCard
          title="SENT"
          value={stats.sentLeads}
          icon={Send}
          description="MESSAGES DELIVERED"
          accentColor="text-accent"
        />
        <StatsCard
          title="FAILED"
          value={stats.failedLeads}
          icon={AlertCircle}
          description="REQUIRE ATTENTION"
          accentColor="text-destructive"
        />
        <StatsCard
          title="PENDING"
          value={stats.pendingLeads}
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
        <RecentLeads leads={stats.recentLeads} />
      </div>

      {/* ── VOICE OPERATIONS ─────────────────────────────── */}
      <div className="space-y-3">
        <h2 className="font-display text-sm font-semibold tracking-widest text-muted-foreground">
          VOICE OPERATIONS
        </h2>

        {/* Loading skeleton */}
        {voiceLoading && (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        )}

        {/* Error state — render nothing, show inline hint */}
        {!voiceLoading && voiceError && (
          <p className="font-mono text-xs text-muted-foreground/60">
            Voice backend offline — start the FastAPI service to see live metrics.
          </p>
        )}

        {/* Stats cards */}
        {!voiceLoading && !voiceError && voiceStats && (
          <>
            {voiceStats.total_calls === 0 ? (
              <div className="rounded-lg border border-border/30 bg-muted/20 p-4">
                <p className="font-mono text-xs text-muted-foreground/70">
                  No voice calls recorded yet. Dispatch your first call from the{' '}
                  <Link href="/leads" className="text-primary hover:underline">
                    Leads page
                  </Link>.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatsCard
                  title="TOTAL CALLS"
                  value={voiceStats.total_calls}
                  icon={Phone}
                  description="AI VOICE CALLS"
                  accentColor="text-primary"
                />
                <StatsCard
                  title="BOOKED"
                  value={voiceStats.booked}
                  icon={CalendarCheck}
                  description="APPOINTMENTS SET"
                  accentColor="text-accent"
                />
                <StatsCard
                  title="AVG DURATION"
                  value={formatSeconds(voiceStats.avg_duration_seconds)}
                  icon={Clock}
                  description="PER CALL"
                />
                <StatsCard
                  title="SUCCESS RATE"
                  value={`${
                    voiceStats.total_calls > 0
                      ? ((voiceStats.booked / voiceStats.total_calls) * 100).toFixed(1)
                      : '0.0'
                  }%`}
                  icon={TrendingUp}
                  description="BOOKING CONVERSION"
                  accentColor={
                    voiceStats.total_calls > 0 &&
                    (voiceStats.booked / voiceStats.total_calls) * 100 > 30
                      ? 'text-accent'
                      : 'text-primary'
                  }
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
