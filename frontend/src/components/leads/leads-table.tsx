'use client';

import { useState } from 'react';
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
import { ArrowUpDown, ExternalLink, Phone, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { dispatchCall } from '@/lib/voice-api';
import { useUsageReporter } from '@/hooks/useUsageReporter';
import { toast } from 'sonner';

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
  const { reportUsage } = useUsageReporter();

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
              <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">CALL</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leads.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={11}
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
