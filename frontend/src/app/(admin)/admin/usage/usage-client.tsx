'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDistanceToNow, format, subDays } from 'date-fns';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { createAdminBrowserClient } from '@/lib/admin-supabase-browser';

type UsageRow = Record<string, unknown>;

/** Safe numeric accessor for unknown-typed row values */
const num = (row: UsageRow, key: string): number => Number(row[key]) || 0;

interface UsageClientProps {
  // Initial data fetched server-side for fast first paint
  initialUsageData: UsageRow[];
}


export function UsageClient({ initialUsageData }: UsageClientProps) {
  const [usageData, setUsageData] = useState<UsageRow[]>(initialUsageData);
  const [isLive, setIsLive] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [mounted, setMounted] = useState(false);
  const channelRef = useRef<ReturnType<ReturnType<typeof createAdminBrowserClient>['channel']> | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // ─── Aggregate totals ─────────────────────────────────────────────────────
  interface Aggregate {
    scrape_count: number;
    pipeline_run_count: number;
    call_count: number;
    email_sent_count: number;
    whatsapp_sent_count: number;
  }
  const aggregate = useMemo(
    () =>
      usageData.reduce<Aggregate>(
        (acc, curr) => ({
          scrape_count: acc.scrape_count + num(curr, 'scrape_count'),
          pipeline_run_count: acc.pipeline_run_count + num(curr, 'pipeline_run_count'),
          call_count: acc.call_count + num(curr, 'call_count'),
          email_sent_count: acc.email_sent_count + num(curr, 'email_sent_count'),
          whatsapp_sent_count: acc.whatsapp_sent_count + num(curr, 'whatsapp_sent_count'),
        }),
        {
          scrape_count: 0,
          pipeline_run_count: 0,
          call_count: 0,
          email_sent_count: 0,
          whatsapp_sent_count: 0,
        },
      ),
    [usageData],
  );

  // ─── Refresh all usage data from Supabase ────────────────────────────────
  const refreshUsageData = useCallback(async () => {
    try {
      const supabase = createAdminBrowserClient();
      const { data } = await supabase
        .from('user_usage')
        .select('*, user_profiles(full_name, email, status)')
        .order('last_active_at', { ascending: false });

      if (data) {
        setUsageData(data);
        setLastUpdated(new Date());
      }
    } catch (err) {
      console.error('[UsageClient] Failed to refresh usage data:', err);
    }
  }, []);

  // ─── Supabase Realtime subscription ──────────────────────────────────────
  useEffect(() => {
    let supabase: ReturnType<typeof createAdminBrowserClient>;
    try {
      supabase = createAdminBrowserClient();
    } catch {
      console.warn('[UsageClient] Admin Supabase not configured — Realtime disabled');
      return;
    }

    const channel = supabase
      .channel('admin-usage-realtime')
      .on(
        'postgres_changes',
        {
          event: '*', // INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'user_usage',
        },
        (_payload: unknown) => {
          // Re-fetch full data with joined user_profiles on any change
          void refreshUsageData();
        },
      )
      .subscribe((status: string) => {
        if (status === 'SUBSCRIBED') {
          setIsLive(true);
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          setIsLive(false);
        }
      });

    channelRef.current = channel;

    return () => {
      setIsLive(false);
      supabase.removeChannel(channel);
    };
  }, [refreshUsageData]);

  // ─── Chart data (last 7 days approximation) ───────────────────────────────
  const chartData = useMemo(() => {
    const days = Array.from({ length: 7 }).map((_, i) => {
      const d = subDays(new Date(), 6 - i);
      return {
        date: format(d, 'MMM dd'),
        dateObj: d,
        activeUsers: 0,
        pipelines: 0,
      };
    });

    usageData.forEach((usage) => {
      if (!usage.last_active_at) return;
      const usageDate = format(new Date(String(usage.last_active_at)), 'MMM dd');
      const dayData = days.find((d) => d.date === usageDate);
      if (dayData) {
        dayData.activeUsers += 1;
        dayData.pipelines += num(usage, 'pipeline_run_count') > 0 ? 1 : 0;
      }
    });

    return days;
  }, [usageData]);

  // ─── Top users ────────────────────────────────────────────────────────────
  const topUsers = useMemo(
    () =>
      [...usageData]
        .map((usage): UsageRow & { totalActivity: number } => ({
          ...usage,
          totalActivity:
            num(usage, 'scrape_count') +
            num(usage, 'pipeline_run_count') +
            num(usage, 'call_count') +
            num(usage, 'email_sent_count') +
            num(usage, 'whatsapp_sent_count'),
        }))
        .filter((u) => u.totalActivity > 0)
        .sort((a, b) => b.totalActivity - a.totalActivity)
        .slice(0, 10),
    [usageData],
  );

  return (
    <div className="space-y-6">
      {/* ── Aggregate Cards ─────────────────────────────────────────────────── */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Scrapes', value: aggregate.scrape_count },
          { label: 'Pipelines', value: aggregate.pipeline_run_count },
          { label: 'Calls', value: aggregate.call_count },
          { label: 'Emails', value: aggregate.email_sent_count },
          { label: 'WhatsApp', value: aggregate.whatsapp_sent_count },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{value.toLocaleString()}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Live Status Bar ──────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between rounded-lg border border-border/40 bg-muted/20 px-4 py-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block h-2 w-2 rounded-full ${isLive ? 'animate-pulse bg-green-500' : 'bg-yellow-500'}`}
          />
          <span className="text-xs text-muted-foreground font-mono">
            {isLive ? 'LIVE — auto-updating in real time' : 'Connecting to live feed...'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            Last updated: {formatDistanceToNow(lastUpdated, { addSuffix: true })}
          </span>
          <button
            onClick={refreshUsageData}
            className="text-xs text-primary hover:underline font-mono"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* ── Activity Chart ────────────────────────────────────────────────── */}
        <Card className="col-span-1 md:col-span-2">
          <CardHeader>
            <CardTitle>Recent Activity (Approximation)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888833" />
                    <XAxis
                      dataKey="date"
                      stroke="#888888"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#888888"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `${value}`}
                      allowDecimals={false}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Legend wrapperStyle={{ paddingTop: '20px' }} />
                    <Bar
                      dataKey="activeUsers"
                      name="Active Users"
                      fill="hsl(var(--primary))"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                    />
                    <Bar
                      dataKey="pipelines"
                      name="Pipeline Runs"
                      fill="hsl(var(--secondary))"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full flex items-center justify-center text-muted-foreground text-sm">
                  Loading chart...
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-4 text-center">
              Note: Chart displays users active on specific days based on their last activity timestamp.
            </p>
          </CardContent>
        </Card>

        {/* ── Top Users Table ───────────────────────────────────────────────── */}
        <Card className="col-span-1 md:col-span-2">
          <CardHeader>
            <CardTitle>Top Users by Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead className="text-right">Scrapes</TableHead>
                  <TableHead className="text-right">Pipelines</TableHead>
                  <TableHead className="text-right">Calls</TableHead>
                  <TableHead className="text-right">Total Activity</TableHead>
                  <TableHead className="text-right">Last Active</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topUsers.map((usage) => {
                  const profiles = usage.user_profiles as { full_name?: string; email?: string } | null;
                  const lastActive = usage.last_active_at ? String(usage.last_active_at) : null;
                  return (
                    <TableRow key={String(usage.id)}>
                      <TableCell className="font-medium">
                        <div>{profiles?.full_name || 'Unknown'}</div>
                        <div className="text-xs text-muted-foreground">{profiles?.email}</div>
                      </TableCell>
                      <TableCell className="text-right">{num(usage, 'scrape_count')}</TableCell>
                      <TableCell className="text-right">{num(usage, 'pipeline_run_count')}</TableCell>
                      <TableCell className="text-right">{num(usage, 'call_count')}</TableCell>
                      <TableCell className="text-right font-bold">{usage.totalActivity}</TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {lastActive
                          ? formatDistanceToNow(new Date(lastActive), { addSuffix: true })
                          : 'Never'}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {topUsers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      {usageData.length === 0
                        ? 'No usage data yet. Run a pipeline to see activity here.'
                        : 'No active users found.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
