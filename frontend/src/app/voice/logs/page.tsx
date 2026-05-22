'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ChevronDown, ChevronRight, RefreshCw, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { clearLogs, getLogs, type LogEntry } from '@/lib/voice-api';

// ── Constants ────────────────────────────────────────────────

const LEVEL_OPTIONS = ['ALL', 'INFO', 'WARNING', 'ERROR', 'DEBUG'] as const;
const SOURCE_OPTIONS = ['ALL', 'server', 'agent', 'db', 'livekit'] as const;
const LIMIT_OPTIONS = [50, 100, 200, 500] as const;

type LevelOption = (typeof LEVEL_OPTIONS)[number];
type SourceOption = (typeof SOURCE_OPTIONS)[number];
type LimitOption = (typeof LIMIT_OPTIONS)[number];

// ── Helpers ──────────────────────────────────────────────────

/** Format ISO timestamp → HH:MM:SS (24-hour) */
function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/** Return Tailwind classes for a given log level */
function levelClass(level: string): string {
  switch (level.toUpperCase()) {
    case 'ERROR':
      return 'text-red-500 font-bold';
    case 'WARNING':
      return 'text-yellow-500 font-bold';
    case 'DEBUG':
      return 'text-purple-400';
    default:
      return 'text-slate-400';
  }
}

/** Return a fixed-width label string for a level */
function levelLabel(level: string): string {
  const padded = level.toUpperCase().padEnd(7);
  return padded;
}

// ── Log Row ──────────────────────────────────────────────────

interface LogRowProps {
  log: LogEntry;
  expanded: boolean;
  onToggle: () => void;
}

function LogRow({ log, expanded, onToggle }: LogRowProps) {
  const hasDetail = Boolean(log.detail);

  return (
    <div className="border-b border-border/10 last:border-0">
      {/* Main row */}
      <div
        className={`flex items-start gap-3 px-3 py-1.5 transition-colors duration-150 ${
          hasDetail
            ? 'cursor-pointer hover:bg-white/[0.03]'
            : ''
        }`}
        onClick={hasDetail ? onToggle : undefined}
        role={hasDetail ? 'button' : undefined}
        tabIndex={hasDetail ? 0 : undefined}
        onKeyDown={
          hasDetail
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggle();
                }
              }
            : undefined
        }
      >
        {/* Expand toggle */}
        <span className="mt-[1px] w-3 shrink-0 text-muted-foreground/40">
          {hasDetail ? (
            expanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )
          ) : (
            <span className="inline-block h-3 w-3" />
          )}
        </span>

        {/* Timestamp */}
        <span className="w-20 shrink-0 text-muted-foreground/60">
          {formatTime(log.timestamp)}
        </span>

        {/* Level badge */}
        <span className={`w-16 shrink-0 ${levelClass(log.level)}`}>
          [{levelLabel(log.level)}]
        </span>

        {/* Source tag */}
        <span className="w-20 shrink-0 text-slate-500">
          [{log.source}]
        </span>

        {/* Message */}
        <span className="min-w-0 flex-1 break-all text-green-300/90">
          {log.message}
        </span>
      </div>

      {/* Expanded detail */}
      {hasDetail && expanded && (
        <pre className="bg-muted/80 text-foreground border-t border-border/20 p-3 mt-0 rounded-b overflow-x-auto text-[10px] leading-relaxed whitespace-pre-wrap break-all">
          {log.detail}
        </pre>
      )}
    </div>
  );
}

// ── Skeleton ─────────────────────────────────────────────────

function TerminalSkeleton() {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="flex gap-3"
          style={{ opacity: 1 - i * 0.06 }}
        >
          <div className="h-3 w-20 animate-pulse rounded bg-muted" />
          <div className="h-3 w-16 animate-pulse rounded bg-muted" />
          <div className="h-3 w-20 animate-pulse rounded bg-muted" />
          <div
            className="h-3 animate-pulse rounded bg-muted"
            style={{ width: `${40 + ((i * 17) % 45)}%` }}
          />
        </div>
      ))}
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────

export default function SystemLogsPage() {
  // ── Server-side filter state ──────────────────────────────
  const [level, setLevel] = useState<LevelOption>('ALL');
  const [source, setSource] = useState<SourceOption>('ALL');
  const [limit, setLimit] = useState<LimitOption>(200);

  // ── Client-side filter state ──────────────────────────────
  const [search, setSearch] = useState('');

  // ── Data state ────────────────────────────────────────────
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Expand/collapse state ─────────────────────────────────
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // ── Scroll container ref ──────────────────────────────────
  const scrollRef = useRef<HTMLDivElement>(null);

  // ── Fetch logs ────────────────────────────────────────────

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const lvl = level !== 'ALL' ? level : undefined;
      const src = source !== 'ALL' ? source : undefined;
      const data = await getLogs(limit, lvl, src);
      setLogs(data);
      setExpandedIds(new Set()); // collapse all on refresh
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch logs';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [level, source, limit]);

  // Re-fetch whenever server-side filters change
  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  // ── Toggle expand ─────────────────────────────────────────

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // ── Clear logs handler ────────────────────────────────────

  const handleClearLogs = async () => {
    try {
      await clearLogs();
      setLogs([]);
      setExpandedIds(new Set());
      toast.success('System logs cleared successfully.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to clear logs';
      toast.error(`Clear failed: ${msg}`);
    }
  };

  // ── Client-side filtered view ─────────────────────────────

  const filteredLogs = search.trim()
    ? logs.filter((log) =>
        log.message.toLowerCase().includes(search.toLowerCase()),
      )
    : logs;

  // ── Render ────────────────────────────────────────────────

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* ── Header ─────────────────────────────────────── */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
          SYSTEM TELEMETRY LOGS
        </h1>
        <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
          REAL-TIME PROCESS METRICS &amp; ERROR TELEMETRY
        </p>
      </div>

      {/* ── Filters & Actions Toolbar ───────────────────── */}
      <div className="rounded-lg border border-border/50 bg-card/60 p-4 backdrop-blur-sm">
        <div className="flex flex-wrap items-end gap-3">
          {/* Level Selector */}
          <div className="flex flex-col gap-1">
            <label className="font-mono text-[10px] tracking-wider text-muted-foreground">
              LEVEL
            </label>
            <Select
              value={level}
              onValueChange={(v) => setLevel(v as LevelOption)}
            >
              <SelectTrigger className="h-8 w-32 font-mono text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LEVEL_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt} className="font-mono text-xs">
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Source Selector */}
          <div className="flex flex-col gap-1">
            <label className="font-mono text-[10px] tracking-wider text-muted-foreground">
              SOURCE
            </label>
            <Select
              value={source}
              onValueChange={(v) => setSource(v as SourceOption)}
            >
              <SelectTrigger className="h-8 w-32 font-mono text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SOURCE_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt} className="font-mono text-xs">
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Limit Selector */}
          <div className="flex flex-col gap-1">
            <label className="font-mono text-[10px] tracking-wider text-muted-foreground">
              LIMIT
            </label>
            <Select
              value={String(limit)}
              onValueChange={(v) => setLimit(Number(v) as LimitOption)}
            >
              <SelectTrigger className="h-8 w-24 font-mono text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LIMIT_OPTIONS.map((opt) => (
                  <SelectItem
                    key={opt}
                    value={String(opt)}
                    className="font-mono text-xs"
                  >
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Client-side Message Search */}
          <div className="flex flex-1 flex-col gap-1 min-w-[180px]">
            <label className="font-mono text-[10px] tracking-wider text-muted-foreground">
              SEARCH MESSAGES
            </label>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by message text…"
              className="h-8 font-mono text-xs placeholder:text-muted-foreground/40"
            />
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchLogs()}
            className="h-8 gap-1.5 font-display text-xs tracking-wider"
            disabled={loading}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            REFRESH CONSOLE
          </Button>

          {/* Clear All Logs — with AlertDialog confirmation */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="destructive"
                size="sm"
                className="h-8 gap-1.5 font-display text-xs tracking-wider"
              >
                <Trash2 className="h-3.5 w-3.5" />
                CLEAR ALL LOGS
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="font-display tracking-wider">
                  CLEAR ALL SYSTEM LOGS?
                </AlertDialogTitle>
                <AlertDialogDescription className="font-mono text-xs leading-relaxed">
                  This permanently deletes all telemetry records. This action
                  cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="font-display text-xs tracking-wider">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => void handleClearLogs()}
                  className="bg-destructive font-display text-xs tracking-wider text-destructive-foreground hover:bg-destructive/90"
                >
                  Clear All
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {/* Result count badge */}
        {!loading && !error && (
          <p className="mt-3 font-mono text-[10px] text-muted-foreground/60">
            {filteredLogs.length === logs.length
              ? `${logs.length} ENTRIES`
              : `${filteredLogs.length} / ${logs.length} ENTRIES (FILTERED)`}
          </p>
        )}
      </div>

      {/* ── Console Terminal ────────────────────────────── */}
      {/*
        Custom scrollbar via webkit pseudo-elements.
        We inject a <style> tag scoped to this component.
      */}
      <style>{`
        .log-terminal::-webkit-scrollbar {
          width: 6px;
        }
        .log-terminal::-webkit-scrollbar-track {
          background: transparent;
        }
        .log-terminal::-webkit-scrollbar-thumb {
          background: hsl(var(--border) / 0.5);
          border-radius: 3px;
        }
        .log-terminal::-webkit-scrollbar-thumb:hover {
          background: hsl(var(--border));
        }
      `}</style>

      <div
        ref={scrollRef}
        className="log-terminal h-[600px] overflow-y-auto rounded-md border border-border/40 bg-black/80 p-4 font-mono text-xs text-green-400"
      >
        {/* Loading skeleton */}
        {loading && <TerminalSkeleton />}

        {/* Error state */}
        {!loading && error && (
          <div className="flex h-full flex-col items-center justify-center gap-3">
            <p className="text-red-400">ERROR: {error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void fetchLogs()}
              className="font-display text-xs tracking-wider"
            >
              RETRY
            </Button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && filteredLogs.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <span className="text-2xl">🖥️</span>
            <p className="text-muted-foreground/70">
              Console telemetry empty.
            </p>
            <p className="text-muted-foreground/50">
              Trigger calls to record network/worker process events.
            </p>
          </div>
        )}

        {/* Log rows */}
        {!loading && !error && filteredLogs.length > 0 && (
          <div>
            {filteredLogs.map((log) => (
              <LogRow
                key={log.id}
                log={log}
                expanded={expandedIds.has(log.id)}
                onToggle={() => toggleExpand(log.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
