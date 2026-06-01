'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  ChevronRight,
  Rocket,
  Pause,
  Play,
  Loader2,
  AlertTriangle,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  CalendarDays,
  RefreshCw,
} from 'lucide-react';

import {
  getCampaigns,
  runCampaignNow,
  updateCampaignStatus,
  type Campaign,
} from '@/lib/voice-api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

// ── Types ────────────────────────────────────────────────────

interface ParsedContact {
  phone: string;
  lead_name?: string;
  business_name?: string;
  service_type?: string;
}

// ── Helpers ──────────────────────────────────────────────────

function safeParseCampaignContacts(contactsJson: string): ParsedContact[] {
  try {
    return JSON.parse(contactsJson) as ParsedContact[];
  } catch {
    return [];
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function computeProgress(campaign: Campaign): number {
  const contacts = safeParseCampaignContacts(campaign.contacts_json);
  const total = contacts.length;
  if (total === 0) return 0;
  return Math.round(
    ((campaign.total_dispatched + campaign.total_failed) / total) * 100,
  );
}

// ── Status Badge ─────────────────────────────────────────────

function StatusBadge({ status }: { status: Campaign['status'] }) {
  if (status === 'active') {
    return (
      <Badge
        variant="outline"
        className="font-mono text-[10px] tracking-wider uppercase bg-accent/15 text-accent border-accent/30"
      >
        <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
        ACTIVE
      </Badge>
    );
  }
  if (status === 'paused') {
    return (
      <Badge
        variant="outline"
        className="font-mono text-[10px] tracking-wider uppercase bg-primary/10 text-primary border-primary/30"
      >
        PAUSED
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="font-mono text-[10px] tracking-wider uppercase bg-muted/30 text-muted-foreground border-muted/50"
    >
      COMPLETED
    </Badge>
  );
}

// ── Stat Card ────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  accent?: string;
}) {
  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardContent className="p-4 flex items-center gap-4">
        <div
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-md',
            accent ?? 'bg-primary/10',
          )}
        >
          <Icon className={cn('h-5 w-5', accent ? 'text-white' : 'text-primary')} />
        </div>
        <div>
          <p className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
            {label}
          </p>
          <p className="font-display text-xl font-bold tracking-wider text-foreground">
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runningAction, setRunningAction] = useState(false);

  // ── Fetch Campaign ──────────────────────────────────────────

  const fetchCampaign = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const campaigns = await getCampaigns();
      const found = campaigns.find((c) => c.id === id);
      if (!found) {
        setError(`Campaign with ID "${id}" not found`);
      } else {
        setCampaign(found);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load campaign',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchCampaign();
  }, [fetchCampaign]);

  // ── Derived Data ────────────────────────────────────────────

  const contacts = campaign
    ? safeParseCampaignContacts(campaign.contacts_json)
    : [];
  const percentage = campaign ? computeProgress(campaign) : 0;

  // ── Handlers ────────────────────────────────────────────────

  const handleRunNow = async () => {
    if (!campaign) return;
    setRunningAction(true);
    try {
      await runCampaignNow(campaign.id);
      toast.success(
        `Campaign "${campaign.name}" launched! Dispatching ${contacts.length} calls…`,
      );
      // Refetch to get updated stats
      void fetchCampaign();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to launch campaign',
      );
    } finally {
      setRunningAction(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!campaign) return;
    const newStatus: Campaign['status'] =
      campaign.status === 'active' ? 'paused' : 'active';
    setRunningAction(true);
    try {
      await updateCampaignStatus(campaign.id, newStatus);
      setCampaign((prev) => (prev ? { ...prev, status: newStatus } : prev));
      toast.success(
        `Campaign ${newStatus === 'paused' ? 'paused' : 'resumed'} successfully`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to update campaign status',
      );
    } finally {
      setRunningAction(false);
    }
  };

  // ── Loading State ───────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex-1 space-y-6 pb-10">
        {/* Breadcrumb skeleton */}
        <div className="h-4 w-48 animate-pulse rounded bg-muted" />
        <div className="h-8 w-72 animate-pulse rounded bg-muted" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="border-border/50 bg-card/50">
              <CardContent className="p-4">
                <div className="h-12 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card className="border-border/50 bg-card/50">
          <CardContent className="p-6">
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-4 animate-pulse rounded bg-muted" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Error State ─────────────────────────────────────────────

  if (error || !campaign) {
    return (
      <div className="flex-1 space-y-6 pb-10">
        <div className="flex items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-6">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div className="space-y-3">
            <p className="font-mono text-sm text-destructive">
              {error ?? 'Campaign not found'}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void fetchCampaign()}
                className="font-display text-xs tracking-wider"
              >
                RETRY
              </Button>
              <Button
                variant="outline"
                size="sm"
                asChild
                className="font-display text-xs tracking-wider"
              >
                <Link href="/voice/campaigns">BACK TO CAMPAIGNS</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Main Render ─────────────────────────────────────────────

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
        <Link
          href="/voice/campaigns"
          className="hover:text-primary transition-colors"
        >
          CAMPAIGNS
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-bold uppercase tracking-wider">
          {campaign.name}
        </span>
      </nav>

      {/* Page Header */}
      <div className="flex items-end justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
              {campaign.name.toUpperCase()}
            </h1>
            <StatusBadge status={campaign.status} />
          </div>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            CAMPAIGN TELEMETRY &amp; DISPATCH CONTROLS
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void fetchCampaign()}
          className="font-display text-xs tracking-wider border-border/50"
        >
          <RefreshCw className="mr-2 h-3.5 w-3.5" />
          REFRESH
        </Button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          icon={Users}
          label="Contacts Size"
          value={contacts.length}
          accent="bg-primary/20"
        />
        <StatCard
          icon={CheckCircle2}
          label="Dispatched Success"
          value={campaign.total_dispatched}
          accent="bg-accent/20"
        />
        <StatCard
          icon={XCircle}
          label="Dispatched Failed"
          value={campaign.total_failed}
          accent="bg-destructive/20"
        />
      </div>

      {/* Progress Bar */}
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardContent className="p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-display text-[10px] tracking-widest text-muted-foreground uppercase">
              Campaign Progress
            </span>
            <span className="font-mono text-sm font-bold text-foreground">
              {percentage}%
            </span>
          </div>
          <div className="w-full bg-muted h-2 rounded overflow-hidden">
            <div
              className="bg-accent h-full transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-muted-foreground/60">
              {campaign.total_dispatched + campaign.total_failed} / {contacts.length} processed
            </span>
            <span className="font-mono text-[10px] text-muted-foreground/60">
              {campaign.total_dispatched} OK · {campaign.total_failed} FAIL
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Campaign Control Center + Properties */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Control Center */}
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="p-5 space-y-4">
            <h2 className="font-display text-sm font-bold tracking-wider text-foreground uppercase">
              Control Center
            </h2>
            <div className="flex flex-wrap gap-3">
              <Button
                size="sm"
                onClick={handleRunNow}
                disabled={runningAction || campaign.status === 'completed'}
                className="font-display text-xs tracking-wider"
              >
                {runningAction ? (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Rocket className="mr-2 h-3.5 w-3.5" />
                )}
                RUN NOW
              </Button>

              {campaign.status !== 'completed' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleToggleStatus}
                  disabled={runningAction}
                  className="font-display text-xs tracking-wider border-border/50"
                >
                  {campaign.status === 'active' ? (
                    <>
                      <Pause className="mr-2 h-3.5 w-3.5" />
                      PAUSE
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-3.5 w-3.5" />
                      RESUME
                    </>
                  )}
                </Button>
              )}
            </div>

            {campaign.status === 'completed' && (
              <p className="font-mono text-[10px] text-muted-foreground/60 tracking-wide">
                This campaign has completed. No further actions available.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Campaign Properties */}
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="p-5 space-y-3">
            <h2 className="font-display text-sm font-bold tracking-wider text-foreground uppercase">
              Configuration
            </h2>
            <MetaRow
              icon={CalendarDays}
              label="CREATED"
              value={formatDate(campaign.created_at)}
            />
            <MetaRow
              icon={Clock}
              label="SCHEDULE"
              value={`${campaign.schedule_type.toUpperCase()} @ ${campaign.schedule_time}`}
            />
            <MetaRow
              icon={Clock}
              label="CALL DELAY"
              value={`${campaign.call_delay_seconds}s between calls`}
            />
            {campaign.last_run_at && (
              <MetaRow
                icon={Rocket}
                label="LAST RUN"
                value={formatDate(campaign.last_run_at)}
              />
            )}
            {campaign.agent_profile_id && (
              <MetaRow
                icon={Users}
                label="PROFILE ID"
                value={campaign.agent_profile_id}
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* System Prompt */}
      {campaign.system_prompt && (
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="p-5 space-y-2">
            <h2 className="font-display text-sm font-bold tracking-wider text-foreground uppercase">
              System Prompt Override
            </h2>
            <pre className="font-mono text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed bg-muted/20 rounded-md p-4 border border-border/30">
              {campaign.system_prompt}
            </pre>
          </CardContent>
        </Card>
      )}

      {/* Contact Telemetry Table */}
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardContent className="p-0">
          <div className="px-5 py-4 border-b border-border/30">
            <h2 className="font-display text-sm font-bold tracking-wider text-foreground uppercase">
              Contact Registry
            </h2>
            <p className="font-mono text-[10px] tracking-wide text-muted-foreground/60 mt-0.5">
              {contacts.length} CONTACTS UPLOADED
            </p>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/30 hover:bg-transparent">
                  <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground w-12">
                    #
                  </TableHead>
                  <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
                    NAME
                  </TableHead>
                  <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
                    PHONE
                  </TableHead>
                  <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
                    BUSINESS
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contacts.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-12 text-center"
                    >
                      <p className="font-display text-xs tracking-widest text-muted-foreground">
                        NO CONTACTS IN THIS CAMPAIGN
                      </p>
                    </TableCell>
                  </TableRow>
                )}

                {contacts.map((contact, i) => (
                  <TableRow
                    key={`${contact.phone}-${i}`}
                    className={cn(
                      'border-border/20 transition-colors hover:bg-primary/5',
                      i % 2 === 0 && 'bg-muted/10',
                    )}
                  >
                    <TableCell className="font-mono text-[10px] text-muted-foreground/50">
                      {i + 1}
                    </TableCell>
                    <TableCell className="font-bold uppercase tracking-wide text-foreground text-sm">
                      {contact.lead_name || '—'}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {contact.phone}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {contact.business_name || '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Meta Row Helper ──────────────────────────────────────────

function MetaRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <Icon className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
      <span className="font-display text-[10px] tracking-widest text-muted-foreground/60 uppercase w-24 shrink-0">
        {label}
      </span>
      <span className="font-mono text-xs text-foreground">
        {value}
      </span>
    </div>
  );
}
