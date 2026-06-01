'use client';

import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Search, Users, AlertTriangle, Phone } from 'lucide-react';
import { getCrmContacts, getCrmCallHistory, type CrmContact, type CallLog } from '@/lib/voice-api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { cn } from '@/lib/utils';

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
    return d.toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: false,
    });
  } catch {
    return ts;
  }
}

// ── Outcome Badge ─────────────────────────────────────────────

function OutcomeBadge({ outcome }: { outcome: string | null }) {
  if (!outcome) return <span className="font-mono text-xs text-muted-foreground/40">—</span>;
  const key = outcome.toLowerCase();
  let cls = '';
  if (key === 'booked') cls = 'bg-accent/15 text-accent border border-accent/30';
  else if (key === 'not_interested') cls = 'bg-destructive/15 text-destructive border border-destructive/30';
  else if (['no_answer', 'busy', 'failed'].includes(key)) cls = 'bg-muted/30 text-muted-foreground border border-muted/50';
  else cls = 'bg-primary/10 text-primary border border-primary/20';
  return (
    <Badge variant="outline" className={cn('font-mono text-[10px] tracking-wider uppercase', cls)}>
      {outcome.replace(/_/g, ' ')}
    </Badge>
  );
}

// ── Call History Timeline ─────────────────────────────────────

interface CallHistoryProps {
  phone: string;
}

function CallHistoryPanel({ phone }: CallHistoryProps) {
  const [history, setHistory] = useState<CallLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getCrmCallHistory(phone)
      .then(({ data }) => {
        if (!cancelled) setHistory(data);
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'Failed to load history');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [phone]);

  if (loading) {
    return (
      <div className="space-y-2 py-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-14 animate-pulse rounded bg-muted/30" />
        ))}
      </div>
    );
  }

  if (error) {
    return <p className="font-mono text-xs text-destructive py-2">{error}</p>;
  }

  if (history.length === 0) {
    return <p className="font-mono text-xs text-muted-foreground/50 py-2">No call history found.</p>;
  }

  return (
    <div className="space-y-2 py-1">
      {history.map((call) => (
        <div
          key={call.id}
          className="rounded-md border border-border/30 bg-background/40 px-4 py-3 space-y-2"
        >
          {/* Top row: outcome + timestamp */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <OutcomeBadge outcome={call.outcome} />
            <span className="font-mono text-[10px] text-muted-foreground/60">
              {formatTimestamp(call.timestamp)}
            </span>
          </div>

          {/* Duration */}
          <div className="flex items-center gap-2">
            <span className="font-display text-[9px] tracking-widest text-muted-foreground/40 uppercase">DURATION</span>
            <span className="font-mono text-xs text-foreground/70">{formatDuration(call.duration_seconds)}</span>
          </div>

          {/* Notes */}
          {call.notes && (
            <p className="font-mono text-xs text-muted-foreground/70 border-l-2 border-primary/20 pl-3 italic leading-relaxed">
              {call.notes}
            </p>
          )}

          {/* Reason */}
          {call.reason && (
            <p className="font-mono text-[10px] text-muted-foreground/50">Reason: {call.reason}</p>
          )}

          {/* Recording */}
          {call.recording_url && (
            <div className="rounded border border-border/30 bg-muted/20 p-1">
              <audio controls src={call.recording_url} className="h-8 w-full" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Contact Row ───────────────────────────────────────────────

function ContactRow({ contact }: { contact: CrmContact }) {
  return (
    <AccordionItem
      value={contact.phone_number}
      className="border border-border/30 rounded-lg mb-2 last:mb-0 overflow-hidden bg-card/50 backdrop-blur-sm"
    >
      <AccordionTrigger className="px-4 py-4 hover:no-underline hover:bg-primary/5 transition-colors group">
        <div className="flex flex-1 items-center gap-4 min-w-0 mr-4">
          {/* Avatar icon */}
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 border border-primary/20">
            <Phone className="h-4 w-4 text-primary/70" />
          </div>

          {/* Name + phone */}
          <div className="min-w-0 flex-1 text-left">
            <p className="font-bold uppercase tracking-wide text-foreground text-sm leading-tight truncate">
              {contact.lead_name ?? <span className="font-normal text-muted-foreground/60 normal-case">Unknown</span>}
            </p>
            <p className="font-mono text-xs text-muted-foreground">{contact.phone_number}</p>
          </div>

          {/* Stats */}
          <div className="hidden sm:flex items-center gap-4 shrink-0">
            <div className="text-center">
              <p className="font-mono text-lg font-bold text-foreground leading-none">{contact.total_calls}</p>
              <p className="font-display text-[9px] tracking-widest text-muted-foreground/50">CALLS</p>
            </div>
            <div className="text-center">
              <p className="font-mono text-lg font-bold text-accent leading-none">{contact.booked}</p>
              <p className="font-display text-[9px] tracking-widest text-muted-foreground/50">BOOKED</p>
            </div>
            <div className="hidden md:block text-right">
              <OutcomeBadge outcome={contact.last_outcome} />
              <p className="font-mono text-[10px] text-muted-foreground/40 mt-1">
                {new Date(contact.last_call).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
          </div>
        </div>
      </AccordionTrigger>

      <AccordionContent className="px-4 pb-4">
        {/* Mobile stats strip */}
        <div className="flex items-center gap-4 mb-3 sm:hidden">
          <div className="text-center">
            <p className="font-mono text-base font-bold text-foreground">{contact.total_calls}</p>
            <p className="font-display text-[9px] tracking-widest text-muted-foreground/50">CALLS</p>
          </div>
          <div className="text-center">
            <p className="font-mono text-base font-bold text-accent">{contact.booked}</p>
            <p className="font-display text-[9px] tracking-widest text-muted-foreground/50">BOOKED</p>
          </div>
          <div>
            <OutcomeBadge outcome={contact.last_outcome} />
          </div>
        </div>

        <div className="border-t border-border/20 pt-3">
          <p className="font-display text-[10px] tracking-widest text-muted-foreground/50 mb-2">CALL HISTORY</p>
          <CallHistoryPanel phone={contact.phone_number} />
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}

// ── Skeleton Row ─────────────────────────────────────────────

function SkeletonRow() {
  return (
    <div className="rounded-lg border border-border/30 bg-card/50 p-4 flex items-center gap-4">
      <div className="h-9 w-9 animate-pulse rounded-full bg-muted shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
      </div>
      <div className="hidden sm:flex gap-4">
        <div className="h-8 w-12 animate-pulse rounded bg-muted" />
        <div className="h-8 w-12 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────

export default function CrmPage() {
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await getCrmContacts();
      setContacts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load CRM contacts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchContacts();
  }, [refreshKey, fetchContacts]);

  // Client-side search filter
  const filtered = contacts.filter((c) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.phone_number.toLowerCase().includes(q) ||
      (c.lead_name ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">CRM VOICE HISTORY</h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">CENTRAL CUSTOMER DATABASE WITH DIALED HISTORY</p>
        </div>
        <Button
          variant="outline" size="sm"
          onClick={() => setRefreshKey((k) => k + 1)}
          disabled={loading}
          className="font-display text-xs tracking-wider border-border/50"
        >
          <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', loading && 'animate-spin')} />
          REFRESH
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/60" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or phone…"
          className="pl-9 font-mono text-sm border-border/50 bg-muted/30 focus-visible:ring-primary/50"
        />
      </div>

      {/* Stats summary */}
      {!loading && !error && contacts.length > 0 && (
        <div className="flex items-center gap-6">
          <Card className="border-border/50 bg-card/40 px-4 py-3 flex items-center gap-3">
            <Users className="h-4 w-4 text-muted-foreground/50" />
            <div>
              <p className="font-mono text-xl font-bold text-foreground">{contacts.length}</p>
              <p className="font-display text-[9px] tracking-widest text-muted-foreground/50">CONTACTS</p>
            </div>
          </Card>
          <Card className="border-border/50 bg-card/40 px-4 py-3 flex items-center gap-3">
            <Phone className="h-4 w-4 text-muted-foreground/50" />
            <div>
              <p className="font-mono text-xl font-bold text-foreground">
                {contacts.reduce((a, c) => a + c.total_calls, 0)}
              </p>
              <p className="font-display text-[9px] tracking-widest text-muted-foreground/50">TOTAL CALLS</p>
            </div>
          </Card>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div className="space-y-2">
            <p className="font-mono text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={() => setRefreshKey((k) => k + 1)} className="font-display text-xs tracking-wider">RETRY</Button>
          </div>
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}
        </div>
      )}

      {/* Empty */}
      {!loading && !error && contacts.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-lg border border-border/30 bg-card/30 py-20">
          <Users className="h-12 w-12 text-muted-foreground/20" />
          <div className="space-y-1 text-center">
            <p className="font-display text-xs tracking-widest text-muted-foreground">NO CRM CONTACTS YET</p>
            <p className="max-w-sm font-mono text-xs text-muted-foreground/60 text-center leading-relaxed">
              Contacts will appear here once outbound calls have been made.
            </p>
          </div>
        </div>
      )}

      {/* No search results */}
      {!loading && !error && contacts.length > 0 && filtered.length === 0 && (
        <div className="rounded-lg border border-border/30 bg-card/30 py-10 text-center">
          <p className="font-display text-xs tracking-widest text-muted-foreground">NO RESULTS FOR &quot;{searchQuery}&quot;</p>
        </div>
      )}

      {/* Accordion contact list */}
      {!loading && filtered.length > 0 && (
        <Accordion type="single" collapsible className="space-y-0">
          {filtered.map((contact) => (
            <ContactRow key={contact.phone_number} contact={contact} />
          ))}
        </Accordion>
      )}

      {/* Footer count */}
      {!loading && !error && filtered.length > 0 && (
        <p className="font-mono text-[10px] tracking-widest text-muted-foreground/40 text-right">
          {filtered.length} CONTACT{filtered.length !== 1 ? 'S' : ''}
          {searchQuery ? ` (filtered from ${contacts.length})` : ''}
        </p>
      )}
    </div>
  );
}
