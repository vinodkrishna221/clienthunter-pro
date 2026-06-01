'use client';

import { useVoiceStats } from '@/hooks/use-voice-stats';
import { StatsCard } from '@/components/dashboard/stats-card';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Phone, Calendar, ThumbsDown, Clock } from 'lucide-react';

// ── Helpers ───────────────────────────────────────────────

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return `${m}m ${sec}s`;
}

function outcomeColor(outcome: string): string {
  const key = outcome.toLowerCase().replace(/\s+/g, '_');
  if (key === 'booked') return 'text-accent';
  if (key === 'not_interested') return 'text-destructive';
  if (key === 'no_answer') return 'text-yellow-400';
  if (key === 'callback') return 'text-blue-400';
  return 'text-muted-foreground';
}

function outcomeDotColor(outcome: string): string {
  const key = outcome.toLowerCase().replace(/\s+/g, '_');
  if (key === 'booked') return 'bg-accent';
  if (key === 'not_interested') return 'bg-destructive';
  if (key === 'no_answer') return 'bg-yellow-400';
  if (key === 'callback') return 'bg-blue-400';
  return 'bg-muted-foreground';
}

// ── Page ──────────────────────────────────────────────────

export default function VoiceDashboardPage() {
  const { stats, loading, error, refetch } = useVoiceStats();

  // ── Loading state ────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex-1 space-y-6 pb-10">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            VOICE DASHBOARD
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            AI VOICE CALLING SYSTEM OVERVIEW
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-64 animate-pulse rounded-lg bg-muted" />
          <div className="h-64 animate-pulse rounded-lg bg-muted" />
        </div>
        <div className="h-48 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  // ── Error state ──────────────────────────────────────────

  if (error) {
    return (
      <div className="flex-1 space-y-6 pb-10">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            VOICE DASHBOARD
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            AI VOICE CALLING SYSTEM OVERVIEW
          </p>
        </div>
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <p className="font-mono text-sm text-destructive">Error: {error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={refetch}
            className="mt-3 font-display text-xs tracking-wider"
          >
            RETRY
          </Button>
        </div>
      </div>
    );
  }

  // ── Safe defaults when stats is null ─────────────────────

  const s = stats ?? {
    total_calls: 0,
    booked: 0,
    not_interested: 0,
    avg_duration_seconds: 0,
    booking_rate_percent: 0,
    outcomes: {},
    timeline: [],
    duration_by_outcome: {},
  };

  const totalOutcomes = Object.values(s.outcomes).reduce((a, b) => a + b, 0);
  const maxTimelineCount = Math.max(...s.timeline.map((t) => t.count), 1);
  const maxDuration = Math.max(
    ...Object.values(s.duration_by_outcome),
    1,
  );

  // ── Render ───────────────────────────────────────────────

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            VOICE DASHBOARD
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            AI VOICE CALLING SYSTEM OVERVIEW
          </p>
        </div>
      </div>

      {/* Empty state banner */}
      {s.total_calls === 0 && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
          <p className="font-mono text-sm text-primary/80">
            No calls yet. Go to{' '}
            <span className="font-bold text-primary">Leads</span> → click 📞{' '}
            <span className="font-bold text-primary">Call</span> to dispatch
            your first AI voice call.
          </p>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="TOTAL CALLS"
          value={s.total_calls}
          icon={Phone}
          description="AI VOICE CALLS"
        />
        <StatsCard
          title="BOOKED"
          value={s.booked}
          icon={Calendar}
          description={`${s.booking_rate_percent}% CONVERSION`}
          accentColor="text-accent"
        />
        <StatsCard
          title="NOT INTERESTED"
          value={s.not_interested}
          icon={ThumbsDown}
          description="DECLINED"
          accentColor="text-destructive"
        />
        {/* AVG DURATION rendered manually — value is a formatted string, not a number */}
        <Card className="border-border/50 bg-card/80 backdrop-blur-sm transition-all duration-300 hover:border-primary/30 hover:shadow-[0_0_20px_hsl(36_100%_50%/0.1)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="font-display text-xs font-semibold tracking-widest text-muted-foreground">
              AVG DURATION
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground/60" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-primary">
              {formatSeconds(s.avg_duration_seconds)}
            </div>
            <p className="mt-1 text-[11px] tracking-wide text-muted-foreground/60">
              PER CALL
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Middle row: Outcomes + Timeline */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Outcomes Breakdown */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-xs font-semibold tracking-widest text-muted-foreground">
              OUTCOMES BREAKDOWN
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.keys(s.outcomes).length === 0 ? (
              <p className="font-mono text-xs text-muted-foreground">
                NO DATA YET
              </p>
            ) : (
              Object.entries(s.outcomes).map(([outcome, count]) => {
                const pct =
                  totalOutcomes > 0
                    ? Math.round((count / totalOutcomes) * 100)
                    : 0;
                return (
                  <div
                    key={outcome}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${outcomeDotColor(outcome)}`}
                      />
                      <span
                        className={`font-mono text-sm uppercase truncate ${outcomeColor(outcome)}`}
                      >
                        {outcome.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-sm font-bold text-foreground">
                        {count}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        ({pct}%)
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* 14-Day Call Timeline */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-xs font-semibold tracking-widest text-muted-foreground">
              CALL TIMELINE — 14 DAYS
            </CardTitle>
          </CardHeader>
          <CardContent>
            {s.timeline.length === 0 ? (
              <p className="font-mono text-xs text-muted-foreground">
                NO DATA YET
              </p>
            ) : (
              <div className="flex items-end gap-1 h-40">
                {s.timeline.map((point) => {
                  const heightPct = Math.max(
                    (point.count / maxTimelineCount) * 100,
                    4,
                  );
                  const dateLabel = new Date(point.date).toLocaleDateString(
                    'en-US',
                    { month: 'short', day: 'numeric' },
                  );
                  return (
                    <div
                      key={point.date}
                      className="flex flex-1 flex-col items-center gap-1 min-w-0"
                    >
                      {/* count label */}
                      {point.count > 0 && (
                        <span className="font-mono text-[9px] text-muted-foreground">
                          {point.count}
                        </span>
                      )}
                      {/* bar */}
                      <div
                        className="w-full rounded-t-sm bg-primary transition-all duration-300"
                        style={{ height: `${heightPct}%`, minHeight: '4px' }}
                        title={`${dateLabel}: ${point.count} calls`}
                      />
                      {/* date label */}
                      <span className="font-mono text-[9px] text-muted-foreground rotate-0 leading-none">
                        {dateLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* AVG Duration by Outcome — full width */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-xs font-semibold tracking-widest text-muted-foreground">
            AVG DURATION BY OUTCOME
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Object.keys(s.duration_by_outcome).length === 0 ? (
            <p className="font-mono text-xs text-muted-foreground">
              NO DATA YET
            </p>
          ) : (
            Object.entries(s.duration_by_outcome).map(([outcome, seconds]) => {
              const widthPct = Math.max(
                (seconds / maxDuration) * 100,
                2,
              );
              return (
                <div key={outcome} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono text-xs uppercase ${outcomeColor(outcome)}`}
                    >
                      {outcome.replace(/_/g, ' ')}
                    </span>
                    <span className="font-mono text-xs font-bold text-foreground">
                      {formatSeconds(seconds)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${outcomeDotColor(outcome)}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
