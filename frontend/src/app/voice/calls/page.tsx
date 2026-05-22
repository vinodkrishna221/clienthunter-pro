'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import {
  RefreshCw,
  Edit3,
  ChevronLeft,
  ChevronRight,
  Loader2,
  PhoneCall,
  AlertTriangle,
} from 'lucide-react';

import { getCalls, updateCallNotes, type CallLog } from '@/lib/voice-api';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
  SheetClose,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

// ── Constants ────────────────────────────────────────────────

const PAGE_LIMIT = 20;

// ── Helpers ──────────────────────────────────────────────────

function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds === undefined) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

function formatTimestamp(ts: string): string {
  try {
    const d = new Date(ts);
    const date = d.toISOString().slice(0, 10);                // YYYY-MM-DD
    const time = d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return `${date} ${time}`;
  } catch {
    return ts;
  }
}

// ── Outcome Badge ─────────────────────────────────────────────

function OutcomeBadge({ outcome }: { outcome: string | null }) {
  if (!outcome) {
    return (
      <span className="font-mono text-xs text-muted-foreground/40">—</span>
    );
  }

  const key = outcome.toLowerCase();
  let cls = '';

  if (key === 'booked') {
    cls = 'bg-accent/15 text-accent border border-accent/30';
  } else if (key === 'not_interested') {
    cls = 'bg-destructive/15 text-destructive border border-destructive/30';
  } else if (['no_answer', 'busy', 'failed'].includes(key)) {
    cls = 'bg-muted/30 text-muted-foreground border border-muted/50';
  } else {
    cls = 'bg-primary/10 text-primary border border-primary/20';
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        'font-mono text-[10px] tracking-wider uppercase',
        cls,
      )}
    >
      {outcome.replace(/_/g, ' ')}
    </Badge>
  );
}

// ── Skeleton Row ─────────────────────────────────────────────

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <TableRow key={i} className="border-border/20">
          {Array.from({ length: 6 }).map((__, j) => (
            <TableCell key={j}>
              <div className="h-4 animate-pulse rounded bg-muted" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

// ── Notes Editor Sheet ───────────────────────────────────────

interface NotesEditorProps {
  call: CallLog | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (callId: string, notes: string) => void;
}

function NotesEditorSheet({ call, open, onOpenChange, onSaved }: NotesEditorProps) {
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Sync textarea when the target call changes
  useEffect(() => {
    setNotes(call?.notes ?? '');
  }, [call]);

  const handleSave = async () => {
    if (!call) return;
    setSaving(true);
    try {
      await updateCallNotes(call.id, notes);
      onSaved(call.id, notes);
      toast.success('Notes saved successfully');
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save notes',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg border-l border-border/50 bg-card/95 backdrop-blur-sm flex flex-col gap-0 p-0"
      >
        {/* Header */}
        <SheetHeader className="border-b border-border/30 px-6 py-5">
          <SheetTitle className="font-display text-base font-bold tracking-wider text-foreground uppercase">
            Edit Call Notes
          </SheetTitle>
          <SheetDescription className="font-mono text-xs tracking-wide text-muted-foreground">
            CALL ID: {call?.id ?? '—'}
          </SheetDescription>
        </SheetHeader>

        {/* Metadata section */}
        {call && (
          <div className="px-6 py-4 space-y-3 border-b border-border/20 bg-muted/10">
            <MetaRow label="LEAD" value={call.lead_name ?? '—'} strong />
            <MetaRow label="PHONE" value={call.phone_number} mono />
            <MetaRow label="DATE" value={formatTimestamp(call.timestamp)} mono />
            <MetaRow
              label="DURATION"
              value={formatDuration(call.duration_seconds)}
              mono
            />
            <div className="flex items-start gap-3">
              <span className="font-display text-[10px] tracking-widest text-muted-foreground/60 uppercase w-20 shrink-0 pt-0.5">
                OUTCOME
              </span>
              <OutcomeBadge outcome={call.outcome} />
            </div>
            {call.reason && (
              <MetaRow label="REASON" value={call.reason} mono />
            )}
          </div>
        )}

        {/* Notes textarea */}
        <div className="flex-1 overflow-auto px-6 py-5 space-y-2">
          <label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
            Notes / Summary
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add call notes, follow-up actions, or a summary…"
            rows={10}
            className={cn(
              'w-full resize-none rounded-md border border-border/50',
              'bg-background/60 px-4 py-3',
              'font-mono text-sm text-foreground placeholder:text-muted-foreground/40',
              'focus:outline-none focus:ring-1 focus:ring-primary/50',
              'transition-colors',
            )}
          />
        </div>

        {/* Footer */}
        <SheetFooter className="flex flex-row gap-3 border-t border-border/30 px-6 py-4">
          <SheetClose asChild>
            <Button
              variant="outline"
              size="sm"
              className="font-display text-xs tracking-wider"
            >
              CANCEL
            </Button>
          </SheetClose>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="font-display text-xs tracking-wider"
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                SAVING…
              </>
            ) : (
              'SAVE NOTES'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function MetaRow({
  label,
  value,
  mono = false,
  strong = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  strong?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="font-display text-[10px] tracking-widest text-muted-foreground/60 uppercase w-20 shrink-0 pt-0.5">
        {label}
      </span>
      <span
        className={cn(
          'text-sm text-foreground break-all',
          mono && 'font-mono',
          strong && 'font-bold uppercase tracking-wide',
        )}
      >
        {value}
      </span>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────

export default function CallLogsPage() {
  const [logs, setLogs] = useState<CallLog[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Sheet state
  const [selectedCall, setSelectedCall] = useState<CallLog | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  // ── Fetch ───────────────────────────────────────────────────

  const fetchLogs = useCallback(async (targetPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCalls(targetPage, PAGE_LIMIT);
      setLogs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load call logs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLogs(page);
  }, [page, refreshKey, fetchLogs]);

  // ── Handlers ────────────────────────────────────────────────

  const handleRefresh = () => {
    setPage(1);
    setRefreshKey((k) => k + 1);
  };

  const handleEditNotes = (call: CallLog) => {
    setSelectedCall(call);
    setSheetOpen(true);
  };

  const handleNotesSaved = (callId: string, notes: string) => {
    setLogs((prev) =>
      prev.map((c) => (c.id === callId ? { ...c, notes } : c)),
    );
  };

  // ── Pagination helpers ──────────────────────────────────────

  const isLastPage = logs.length < PAGE_LIMIT;

  // ── Render ──────────────────────────────────────────────────

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            CALL LOGS
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            SYSTEM OUTBOUND CALL ARCHIVE &amp; RECORDINGS
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading}
          className="font-display text-xs tracking-wider border-border/50"
        >
          <RefreshCw
            className={cn('mr-2 h-3.5 w-3.5', loading && 'animate-spin')}
          />
          REFRESH
        </Button>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div className="space-y-2">
            <p className="font-mono text-sm text-destructive">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              className="font-display text-xs tracking-wider"
            >
              RETRY
            </Button>
          </div>
        </div>
      )}

      {/* Table Card */}
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/30 hover:bg-transparent">
                  <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
                    LEAD / PHONE
                  </TableHead>
                  <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
                    DATE / TIME
                  </TableHead>
                  <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
                    DURATION
                  </TableHead>
                  <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
                    OUTCOME
                  </TableHead>
                  <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
                    RECORDING
                  </TableHead>
                  <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
                    ACTIONS
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {/* Loading Skeleton */}
                {loading && <SkeletonRows />}

                {/* Empty State */}
                {!loading && !error && logs.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-16 text-center"
                    >
                      <div className="flex flex-col items-center gap-3">
                        <PhoneCall className="h-10 w-10 text-muted-foreground/20" />
                        <p className="font-display text-xs tracking-widest text-muted-foreground">
                          NO CALL LOGS ARCHIVED YET
                        </p>
                        <p className="max-w-sm font-mono text-xs text-muted-foreground/60 text-center leading-relaxed">
                          Outbound calls will appear here once campaigns or
                          direct calls are made.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}

                {/* Data Rows */}
                {!loading &&
                  logs.map((call, i) => (
                    <TableRow
                      key={call.id}
                      className={cn(
                        'border-border/20 transition-colors hover:bg-primary/5',
                        i % 2 === 0 && 'bg-muted/10',
                      )}
                    >
                      {/* LEAD / PHONE */}
                      <TableCell className="min-w-[160px]">
                        <div className="space-y-0.5">
                          <p className="font-bold uppercase tracking-wide text-foreground text-sm">
                            {call.lead_name ?? (
                              <span className="text-muted-foreground/40 normal-case font-normal">
                                Unknown
                              </span>
                            )}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {call.phone_number}
                          </p>
                        </div>
                      </TableCell>

                      {/* DATE / TIME */}
                      <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                        {formatTimestamp(call.timestamp)}
                      </TableCell>

                      {/* DURATION */}
                      <TableCell className="font-mono text-sm text-foreground whitespace-nowrap">
                        {formatDuration(call.duration_seconds)}
                      </TableCell>

                      {/* OUTCOME */}
                      <TableCell>
                        <OutcomeBadge outcome={call.outcome} />
                      </TableCell>

                      {/* RECORDING */}
                      <TableCell className="min-w-[220px]">
                        {call.recording_url ? (
                          <div className="rounded border border-border/30 bg-muted/20 p-1">
                            <audio
                              controls
                              src={call.recording_url}
                              className="h-8 w-full max-w-[200px]"
                            />
                          </div>
                        ) : (
                          <span className="font-mono text-[10px] tracking-wider text-muted-foreground/40 uppercase">
                            NO RECORDING
                          </span>
                        )}
                      </TableCell>

                      {/* ACTIONS */}
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditNotes(call)}
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                          title="Edit notes"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span className="sr-only">Edit notes</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Pagination */}
      {!error && (
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-muted-foreground/60">
            PAGE {page} &nbsp;·&nbsp; {loading ? '…' : `${logs.length} RECORDS`}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="font-display text-xs tracking-wider border-border/50"
            >
              <ChevronLeft className="mr-1 h-3.5 w-3.5" />
              PREV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={isLastPage || loading}
              className="font-display text-xs tracking-wider border-border/50"
            >
              NEXT
              <ChevronRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Notes Editor Sheet */}
      <NotesEditorSheet
        call={selectedCall}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onSaved={handleNotesSaved}
      />
    </div>
  );
}
