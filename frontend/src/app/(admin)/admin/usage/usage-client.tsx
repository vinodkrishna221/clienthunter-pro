'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDistanceToNow, format, subDays } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function UsageClient({ usageData }: { usageData: any[] }) {
  // Process data for charts
  const chartData = useMemo(() => {
    // Generate last 7 days array
    const days = Array.from({ length: 7 }).map((_, i) => {
      const d = subDays(new Date(), 6 - i);
      return {
        date: format(d, 'MMM dd'),
        dateObj: d,
        activeUsers: 0,
        scrapes: 0,
        pipelines: 0,
      };
    });

    // We don't have historical usage per day in the schema (only total counts and last_active_at),
    // so we approximate recent activity based on last_active_at for active users.
    // In a real app, you'd query a time-series table.
    usageData.forEach(usage => {
      if (!usage.last_active_at) return;
      const usageDate = format(new Date(usage.last_active_at), 'MMM dd');
      const dayData = days.find(d => d.date === usageDate);
      if (dayData) {
        dayData.activeUsers += 1;
        // Mock distribution of totals to the last active day for visual representation
        dayData.scrapes += usage.scrape_count > 0 ? 1 : 0;
        dayData.pipelines += usage.pipeline_run_count > 0 ? 1 : 0;
      }
    });

    return days;
  }, [usageData]);

  // Process top users
  const topUsers = useMemo(() => {
    return [...usageData]
      .map(usage => ({
        ...usage,
        totalActivity: 
          (usage.scrape_count || 0) + 
          (usage.pipeline_run_count || 0) + 
          (usage.call_count || 0) + 
          (usage.email_sent_count || 0) + 
          (usage.whatsapp_sent_count || 0)
      }))
      .filter(u => u.totalActivity > 0)
      .sort((a, b) => b.totalActivity - a.totalActivity)
      .slice(0, 10);
  }, [usageData]);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="col-span-1 md:col-span-2">
        <CardHeader>
          <CardTitle>Recent Activity (Approximation)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] w-full">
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
                />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                  itemStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Legend wrapperStyle={{ paddingTop: '20px' }} />
                <Bar dataKey="activeUsers" name="Active Users" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <Bar dataKey="pipelines" name="Pipeline Runs" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-muted-foreground mt-4 text-center">
            Note: Chart displays users active on specific days based on their last activity timestamp.
          </p>
        </CardContent>
      </Card>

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
              {topUsers.map((usage) => (
                <TableRow key={usage.id}>
                  <TableCell className="font-medium">
                    <div>{usage.user_profiles?.full_name || 'Unknown'}</div>
                    <div className="text-xs text-muted-foreground">{usage.user_profiles?.email}</div>
                  </TableCell>
                  <TableCell className="text-right">{usage.scrape_count}</TableCell>
                  <TableCell className="text-right">{usage.pipeline_run_count}</TableCell>
                  <TableCell className="text-right">{usage.call_count}</TableCell>
                  <TableCell className="text-right font-bold">{usage.totalActivity}</TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {usage.last_active_at ? formatDistanceToNow(new Date(usage.last_active_at), { addSuffix: true }) : 'Never'}
                  </TableCell>
                </TableRow>
              ))}
              {topUsers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-4 text-muted-foreground">
                    No active users found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
