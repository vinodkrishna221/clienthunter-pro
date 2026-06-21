'use client';

import { useState, useMemo } from 'react';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import type { Lead, LeadStatus } from '@/types/lead';
import { ArrowUpDown, ExternalLink, Phone, Loader2, MessageCircle, X, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { dispatchCall } from '@/lib/voice-api';
import { useUsageReporter } from '@/hooks/useUsageReporter';
import { toast } from 'sonner';
import { sendViaWhatsApp } from '@/lib/whatsapp-chat';

// ── E.164 normalisation ───────────────────────────────────
function normalisePhoneE164(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('91') && digits.length === 12) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  return raw.startsWith('+') ? raw : `+${digits}`;
}

interface LeadsTableProps {
  leads: Lead[];
  currentStatus?: LeadStatus;
  currentSort?: string;
  currentOrder?: 'asc' | 'desc';
}

function getStatusColor(status: LeadStatus): string {
  switch (status) {
    case 'new': return 'border-blue-500/50 bg-blue-500/10 text-blue-400';
    case 'processing': return 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400';
    case 'scored': return 'border-purple-500/50 bg-purple-500/10 text-purple-400';
    case 'ready_to_send': return 'border-green-500/50 bg-green-500/10 text-green-400';
    case 'sent': return 'border-gray-500/50 bg-gray-500/10 text-gray-400';
    case 'failed': return 'border-red-500/50 bg-red-500/10 text-red-400';
    default: return 'border-gray-500/50 bg-gray-500/10 text-gray-400';
  }
}

const statusOptions: { value: string; label: string }[] = [
  { value: 'all', label: 'ALL STATUSES' },
  { value: 'new', label: 'NEW' },
  { value: 'processing', label: 'PROCESSING' },
  { value: 'scored', label: 'SCORED' },
  { value: 'ready_to_send', label: 'READY TO SEND' },
  { value: 'sent', label: 'SENT' },
  { value: 'failed', label: 'FAILED' },
];

export function LeadsTable({ leads, currentStatus, currentSort, currentOrder }: LeadsTableProps) {
  const router = useRouter();
  // Track per-row dialing state: leadId → boolean
  const [dialingIds, setDialingIds] = useState<Set<string>>(new Set());
  // Track per-row WhatsApp sending state
  const [whatsappSendingIds, setWhatsappSendingIds] = useState<Set<string>>(new Set());
  const { reportUsage } = useUsageReporter();

  // ── WhatsApp Queue state ────────────────────────────────────
  const [queueActive, setQueueActive] = useState(false);
  const [queueIndex, setQueueIndex] = useState(0);
  const [queueSentCount, setQueueSentCount] = useState(0);

  // Leads eligible for WhatsApp queue (have phone number)
  const queueableLeads = useMemo(
    () => leads.filter((l) => !!l.phone),
    [leads],
  );
  const currentQueueLead = queueActive ? queueableLeads[queueIndex] : null;

  const handleCall = async (lead: Lead) => {
    if (!lead.phone) {
      toast.error('No phone number available for this lead.');
      return;
    }
    setDialingIds((prev) => new Set(prev).add(lead.id));
    try {
      await dispatchCall({
        phone: normalisePhoneE164(lead.phone),
        lead_name: lead.name ?? 'there',
        business_name: lead.business_type ?? lead.category ?? 'our company',
        service_type: lead.category ?? lead.business_type ?? 'our service',
      });
      reportUsage('call_count', 1);
      toast.success(
        `Outbound AI Agent dispatched to ${lead.name ?? lead.phone} successfully.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Call dispatch failed';
      toast.error(`Call failed: ${msg}`);
    } finally {
      setDialingIds((prev) => {
        const next = new Set(prev);
        next.delete(lead.id);
        return next;
      });
    }
  };

  // ── WhatsApp single-lead handler ────────────────────────────
  const handleWhatsApp = async (lead: Lead) => {
    if (!lead.phone) {
      toast.error('No phone number available for this lead.');
      return;
    }
    setWhatsappSendingIds((prev) => new Set(prev).add(lead.id));
    try {
      const success = await sendViaWhatsApp(
        lead.id,
        lead.phone,
        lead.message,
        lead.preview_url,
      );
      if (success) {
        reportUsage('whatsapp_sent_count', 1);
        toast.success(`WhatsApp opened for ${lead.name ?? lead.phone}`);
      } else {
        toast.error('Popup blocked — please allow popups for this site.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WhatsApp send failed';
      toast.error(msg);
    } finally {
      setWhatsappSendingIds((prev) => {
        const next = new Set(prev);
        next.delete(lead.id);
        return next;
      });
    }
  };

  // ── WhatsApp Queue handlers ─────────────────────────────────
  const startQueue = () => {
    setQueueActive(true);
    setQueueIndex(0);
    setQueueSentCount(0);
  };

  const handleQueueSendNext = async () => {
    if (!currentQueueLead) return;
    const lead = currentQueueLead;
    const success = await sendViaWhatsApp(
      lead.id,
      lead.phone,
      lead.message,
      lead.preview_url,
    );
    if (success) {
      reportUsage('whatsapp_sent_count', 1);
      setQueueSentCount((c) => c + 1);
      if (queueIndex + 1 < queueableLeads.length) {
        setQueueIndex((i) => i + 1);
      } else {
        toast.success(`Queue complete — ${queueSentCount + 1} messages sent!`);
        setQueueActive(false);
      }
    } else {
      toast.error('Popup blocked — please allow popups for this site.');
    }
  };

  const cancelQueue = () => {
    setQueueActive(false);
    if (queueSentCount > 0) {
      toast.info(`Queue stopped — ${queueSentCount} messages sent.`);
    }
  };

  const handleStatusFilter = (status: string) => {
    const params = new URLSearchParams();
    if (status && status !== 'all') params.set('status', status);
    if (currentSort) params.set('sort', currentSort);
    if (currentOrder) params.set('order', currentOrder);
    router.push(`/leads?${params.toString()}`);
  };

  const handleSort = (sort: string) => {
    const params = new URLSearchParams();
    if (currentStatus) params.set('status', currentStatus);
    params.set('sort', sort);
    const newOrder =
      currentSort === sort && currentOrder !== 'desc' ? 'desc' : 'asc';
    params.set('order', newOrder);
    router.push(`/leads?${params.toString()}`);
  };

  const SortButton = ({
    column,
    label,
  }: {
    column: string;
    label: string;
  }) => (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => handleSort(column)}
      className="font-display text-[10px] tracking-widest text-muted-foreground hover:text-foreground"
    >
      {label}
      <ArrowUpDown className="ml-1.5 h-3 w-3" />
    </Button>
  );

  return (
    <div className="space-y-4">
      {/* ── WhatsApp Queue Bar ──────────────────────────────── */}
      {queueActive && currentQueueLead && (
        <div className="flex items-center gap-3 rounded-lg border border-green-500/30 bg-green-500/5 px-4 py-3 backdrop-blur-sm">
          <MessageCircle className="h-4 w-4 shrink-0 text-green-400" />
          <div className="flex-1 min-w-0">
            <p className="font-display text-xs font-bold tracking-wider text-foreground truncate">
              {currentQueueLead.name ?? 'Unknown'}
            </p>
            <p className="font-mono text-[10px] text-muted-foreground">
              {currentQueueLead.phone} · {queueIndex + 1} of {queueableLeads.length}
            </p>
          </div>
          <Badge variant="outline" className="font-mono text-[10px] border-green-500/30 text-green-400">
            {queueSentCount} SENT
          </Badge>
          <Button
            size="sm"
            onClick={() => void handleQueueSendNext()}
            className="h-7 gap-1.5 bg-green-600 font-display text-[10px] tracking-wider text-white hover:bg-green-700"
          >
            SEND & NEXT
            <ChevronRight className="h-3 w-3" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={cancelQueue}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
            title="Cancel queue"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-4">
        <Select value={currentStatus || 'all'} onValueChange={handleStatusFilter}>
          <SelectTrigger className="w-[200px] border-border/50 bg-muted/30 font-mono text-xs tracking-wide">
            <SelectValue placeholder="FILTER BY STATUS" />
          </SelectTrigger>
          <SelectContent className="border-border/50 bg-card font-mono text-xs">
            {statusOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="tracking-wide">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex-1" />

        {/* WhatsApp Queue Start Button */}
        {!queueActive && queueableLeads.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={startQueue}
            className="h-7 gap-1.5 border-green-500/40 font-display text-[10px] tracking-wider text-green-400 hover:border-green-500 hover:bg-green-500/10"
          >
            <MessageCircle className="h-3 w-3" />
            WHATSAPP QUEUE ({queueableLeads.length})
          </Button>
        )}

        <span className="font-mono text-[10px] tracking-widest text-muted-foreground/60">
          {leads.length} TARGET{leads.length !== 1 ? 'S' : ''}
        </span>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-border/50 bg-card/50">
        <Table>
          <TableHeader>
            <TableRow className="border-border/30 hover:bg-transparent">
              <TableHead><SortButton column="name" label="NAME" /></TableHead>
              <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">PHONE</TableHead>
              <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">EMAIL</TableHead>
              <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">WEB</TableHead>
              <TableHead><SortButton column="score" label="SCORE" /></TableHead>
              <TableHead><SortButton column="rating" label="RATING" /></TableHead>
              <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">CATEGORY</TableHead>
              <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">CLAIMED</TableHead>
              <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">STATUS</TableHead>
              <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">PREVIEW</TableHead>
              <TableHead><SortButton column="sent_date" label="SENT" /></TableHead>
              <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">WHATSAPP</TableHead>
              <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">CALL</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leads.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={12}
                  className="py-12 text-center font-display text-xs tracking-widest text-muted-foreground"
                >
                  NO TARGETS FOUND
                </TableCell>
              </TableRow>
            ) : (
              leads.map((lead, i) => (
                <TableRow
                  key={lead.id}
                  className={cn(
                    'border-border/20 transition-colors hover:bg-primary/5',
                    i % 2 === 0 && 'bg-muted/20',
                  )}
                >
                  <TableCell>
                    <Link
                      href={`/leads/${lead.id}`}
                      className="font-medium hover:text-primary hover:underline"
                    >
                      {lead.name}
                    </Link>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {lead.phone}
                  </TableCell>
                  <TableCell>
                    {lead.email ? (
                      <a
                        href={`mailto:${lead.email}`}
                        className="font-mono text-xs text-primary hover:underline"
                      >
                        {lead.email.length > 20
                          ? lead.email.slice(0, 20) + '...'
                          : lead.email}
                      </a>
                    ) : (
                      <span className="text-muted-foreground/40">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {lead.website ? (
                      <a
                        href={lead.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-xs text-primary hover:underline inline-flex items-center gap-1"
                      >
                        {lead.website.length > 20
                          ? lead.website.slice(0, 20) + '...'
                          : lead.website}
                      </a>
                    ) : (
                      <span className="text-muted-foreground/40">—</span>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {lead.score ?? <span className="text-muted-foreground/40">—</span>}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {lead.rating}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {lead.category ?? lead.business_type ?? '—'}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {lead.is_claimed !== null ? (
                      <span className={lead.is_claimed ? 'text-muted-foreground' : 'text-yellow-400 font-semibold'}>
                        {lead.is_claimed ? 'YES' : 'NO'}
                      </span>
                    ) : (
                      <span className="text-muted-foreground/40">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        'font-mono text-[10px] tracking-wider',
                        getStatusColor(lead.status),
                      )}
                    >
                      {lead.status.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {lead.preview_url ? (
                      <a
                        href={lead.preview_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
                      >
                        VIEW
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground/40">—</span>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {lead.sent_date
                      ? new Date(lead.sent_date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })
                      : '—'}
                  </TableCell>
                  {/* ── Click-to-WhatsApp ─────────────────── */}
                  <TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={whatsappSendingIds.has(lead.id) || !lead.phone}
                      onClick={() => void handleWhatsApp(lead)}
                      className="h-7 gap-1.5 border-green-500/40 font-display text-[10px] tracking-wider text-green-400 hover:border-green-500 hover:bg-green-500/10"
                      title={lead.phone ? `WhatsApp ${lead.phone}` : 'No phone number'}
                    >
                      {whatsappSendingIds.has(lead.id) ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <MessageCircle className="h-3 w-3" />
                      )}
                      {whatsappSendingIds.has(lead.id) ? 'OPENING…' : 'MSG'}
                    </Button>
                  </TableCell>
                  {/* ── Click-to-Call ────────────────────── */}
                  <TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={dialingIds.has(lead.id) || !lead.phone}
                      onClick={() => void handleCall(lead)}
                      className="h-7 gap-1.5 border-primary/40 font-display text-[10px] tracking-wider text-primary hover:border-primary hover:bg-primary/10"
                      title={lead.phone ? `Call ${lead.phone}` : 'No phone number'}
                    >
                      {dialingIds.has(lead.id) ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Phone className="h-3 w-3" />
                      )}
                      {dialingIds.has(lead.id) ? 'DIALING…' : 'CALL'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
