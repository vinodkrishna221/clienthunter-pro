'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  Megaphone,
  Plus,
  Trash2,
  Eye,
  RefreshCw,
  Loader2,
  AlertTriangle,
  Rocket,
} from 'lucide-react';

import {
  getCampaigns,
  createCampaign,
  deleteCampaign,
  getAgentProfiles,
  type Campaign,
  type AgentProfile,
  type CreateCampaignRequest,
} from '@/lib/voice-api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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

// ── Helpers ──────────────────────────────────────────────────

interface ParsedContact {
  phone: string;
  lead_name: string;
  business_name: string;
}

function parseContactsText(text: string): {
  contacts: ParsedContact[];
  invalidLines: number[];
} {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l): l is string => l.length > 0);
  const contacts: ParsedContact[] = [];
  const invalidLines: number[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] as string;
    const parts = line.split(',').map((p) => p.trim());
    const phone = parts[0] ?? '';

    // Validate E.164: starts with +, 10-15 digits after +
    const digitsOnly = phone.replace(/[^\d]/g, '');
    if (!phone.startsWith('+') || digitsOnly.length < 10 || digitsOnly.length > 15) {
      invalidLines.push(i + 1); // 1-indexed line numbers
      continue;
    }

    contacts.push({
      phone,
      lead_name: parts[1] ?? 'there',
      business_name: parts[2] ?? 'our company',
    });
  }

  return { contacts, invalidLines };
}

function safeParseCampaignContacts(contactsJson: string): ParsedContact[] {
  try {
    return JSON.parse(contactsJson) as ParsedContact[];
  } catch {
    return [];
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

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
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

// ── Skeleton Card ────────────────────────────────────────────

function SkeletonCards() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i} className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="p-5 space-y-4">
            <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-1.5 w-full animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      ))}
    </>
  );
}

// ── Campaign Card ────────────────────────────────────────────

function CampaignCard({
  campaign,
  onDelete,
}: {
  campaign: Campaign;
  onDelete: (id: string, name: string) => void;
}) {
  const contacts = safeParseCampaignContacts(campaign.contacts_json);
  const percentage = computeProgress(campaign);

  return (
    <Card className="group border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/30 transition-colors">
      <CardContent className="p-5 space-y-4">
        {/* Name + Status */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-sm font-bold tracking-wider text-foreground uppercase leading-tight">
            {campaign.name}
          </h3>
          <StatusBadge status={campaign.status} />
        </div>

        {/* Meta */}
        <div className="flex items-center gap-4 text-muted-foreground">
          <span className="font-mono text-[11px] tracking-wide">
            {contacts.length} CONTACTS
          </span>
          <span className="font-mono text-[11px] tracking-wide">
            {campaign.schedule_type.toUpperCase()} @ {campaign.schedule_time}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="w-full bg-muted h-1.5 rounded overflow-hidden">
            <div
              className="bg-accent h-full transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-muted-foreground">
              {percentage}% COMPLETE
            </span>
            <span className="font-mono text-[10px] text-muted-foreground/60">
              {campaign.total_dispatched} OK · {campaign.total_failed} FAIL
            </span>
          </div>
        </div>

        {/* Created */}
        <p className="font-mono text-[10px] text-muted-foreground/50">
          CREATED {formatDate(campaign.created_at)}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            asChild
            className="font-display text-xs tracking-wider border-border/50 flex-1"
          >
            <Link href={`/voice/campaigns/${campaign.id}`}>
              <Eye className="mr-2 h-3.5 w-3.5" />
              DETAILS
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(campaign.id, campaign.name)}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            title="Delete campaign"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="sr-only">Delete campaign</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Create Campaign Sheet ────────────────────────────────────

interface CreateCampaignSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profiles: AgentProfile[];
  profilesLoading: boolean;
  onCreated: (campaign: Campaign) => void;
}

function CreateCampaignSheet({
  open,
  onOpenChange,
  profiles,
  profilesLoading,
  onCreated,
}: CreateCampaignSheetProps) {
  const [name, setName] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [agentProfileId, setAgentProfileId] = useState<string>('__none__');
  const [scheduleType, setScheduleType] = useState<'once' | 'daily' | 'weekdays'>('once');
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [callDelay, setCallDelay] = useState(3);
  const [contactsText, setContactsText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Parse contacts on change
  const { contacts: parsedContacts, invalidLines } = useMemo(
    () => parseContactsText(contactsText),
    [contactsText],
  );

  const hasContacts = contactsText.trim().length > 0;
  const hasErrors = invalidLines.length > 0;
  const canSubmit =
    name.trim().length > 0 &&
    hasContacts &&
    !hasErrors &&
    parsedContacts.length > 0 &&
    !submitting;

  // Reset form when sheet closes
  useEffect(() => {
    if (!open) {
      setName('');
      setSystemPrompt('');
      setAgentProfileId('__none__');
      setScheduleType('once');
      setScheduleTime('09:00');
      setCallDelay(3);
      setContactsText('');
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const payload: CreateCampaignRequest = {
        name: name.trim(),
        contacts: parsedContacts.map((c) => ({
          phone: c.phone,
          lead_name: c.lead_name,
          business_name: c.business_name,
        })),
        schedule_type: scheduleType,
        schedule_time: scheduleTime,
        call_delay_seconds: callDelay,
      };

      if (systemPrompt.trim()) {
        payload.system_prompt = systemPrompt.trim();
      }
      if (agentProfileId !== '__none__') {
        payload.agent_profile_id = agentProfileId;
      }

      const result = await createCampaign(payload);
      onCreated(result.campaign);
      toast.success(`Campaign "${name.trim()}" created with ${parsedContacts.length} contacts`);
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to create campaign',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl border-l border-border/50 bg-card/95 backdrop-blur-sm flex flex-col gap-0 p-0"
      >
        {/* Header */}
        <SheetHeader className="border-b border-border/30 px-6 py-5">
          <SheetTitle className="font-display text-base font-bold tracking-wider text-foreground uppercase">
            Create Campaign
          </SheetTitle>
          <SheetDescription className="font-mono text-xs tracking-wide text-muted-foreground">
            CONFIGURE OUTBOUND AI VOICE CAMPAIGN
          </SheetDescription>
        </SheetHeader>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Campaign Name */}
          <div className="space-y-2">
            <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
              Campaign Name *
            </Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. HVAC Spring Outreach"
              className="font-mono text-sm bg-background/60"
            />
          </div>

          {/* System Prompt */}
          <div className="space-y-2">
            <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
              System Prompt Override
            </Label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="Optional — leave empty to use default system prompt"
              rows={3}
              className={cn(
                'w-full resize-none rounded-md border border-input',
                'bg-background/60 px-3 py-2',
                'font-mono text-sm text-foreground placeholder:text-muted-foreground/40',
                'focus:outline-none focus:ring-1 focus:ring-ring/50 focus:border-ring',
                'transition-colors',
              )}
            />
          </div>

          {/* Agent Profile */}
          <div className="space-y-2">
            <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
              Agent Profile
            </Label>
            <Select value={agentProfileId} onValueChange={setAgentProfileId}>
              <SelectTrigger className="w-full font-mono text-sm bg-background/60">
                <SelectValue placeholder="Select agent profile" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">
                  <span className="text-muted-foreground">
                    {profilesLoading
                      ? 'Loading profiles…'
                      : profiles.length === 0
                        ? 'No profiles — using system defaults'
                        : 'None (use system defaults)'}
                  </span>
                </SelectItem>
                {profiles.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                    <span className="ml-2 text-muted-foreground text-xs">
                      ({p.voice} / {p.model})
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Schedule Row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
                Schedule Type
              </Label>
              <Select
                value={scheduleType}
                onValueChange={(v) =>
                  setScheduleType(v as 'once' | 'daily' | 'weekdays')
                }
              >
                <SelectTrigger className="w-full font-mono text-sm bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="once">Once</SelectItem>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekdays">Weekdays</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
                Schedule Time
              </Label>
              <Input
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                placeholder="HH:MM"
                className="font-mono text-sm bg-background/60"
              />
            </div>
          </div>

          {/* Call Delay */}
          <div className="space-y-2">
            <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
              Call Delay (seconds between calls)
            </Label>
            <Input
              type="number"
              min={0}
              value={callDelay}
              onChange={(e) => setCallDelay(Number(e.target.value))}
              className="font-mono text-sm bg-background/60 w-32"
            />
          </div>

          {/* Contacts Paste */}
          <div className="space-y-2">
            <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
              Contacts (paste CSV or phone numbers) *
            </Label>
            <textarea
              value={contactsText}
              onChange={(e) => setContactsText(e.target.value)}
              placeholder={`+919876543210,Raj Kumar,Sunrise HVAC\n+918765432109,Priya Sharma,CloudTech Solutions\n\nOR just phone numbers, one per line:\n+919876543210\n+918765432109`}
              rows={8}
              className={cn(
                'w-full resize-none rounded-md border',
                hasErrors ? 'border-destructive' : 'border-input',
                'bg-background/60 px-3 py-2',
                'font-mono text-sm text-foreground placeholder:text-muted-foreground/40',
                'focus:outline-none focus:ring-1',
                hasErrors
                  ? 'focus:ring-destructive/50 focus:border-destructive'
                  : 'focus:ring-ring/50 focus:border-ring',
                'transition-colors',
              )}
            />

            {/* Validation Errors */}
            {hasErrors && (
              <p className="font-mono text-xs text-destructive leading-relaxed">
                Lines {invalidLines.join(', ')} contain invalid phone numbers. All
                phones must be E.164 format (+919876543210).
              </p>
            )}

            {/* Parsed count */}
            {hasContacts && !hasErrors && parsedContacts.length > 0 && (
              <p className="font-mono text-xs text-accent">
                ✓ {parsedContacts.length} contact{parsedContacts.length !== 1 ? 's' : ''} parsed
                successfully
              </p>
            )}
          </div>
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
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="font-display text-xs tracking-wider"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                CREATING…
              </>
            ) : (
              <>
                <Rocket className="mr-2 h-3.5 w-3.5" />
                CREATE CAMPAIGN
              </>
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// ── Main Page ─────────────────────────────────────────────────

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Agent profiles for the create form
  const [profiles, setProfiles] = useState<AgentProfile[]>([]);
  const [profilesLoading, setProfilesLoading] = useState(true);

  // ── Fetch Campaigns ─────────────────────────────────────────

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCampaigns();
      setCampaigns(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load campaigns',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Fetch Agent Profiles ────────────────────────────────────

  const fetchProfiles = useCallback(async () => {
    setProfilesLoading(true);
    try {
      const data = await getAgentProfiles();
      setProfiles(data);
    } catch {
      // Silently handle — profiles dropdown will show "no profiles"
      setProfiles([]);
    } finally {
      setProfilesLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCampaigns();
    void fetchProfiles();
  }, [fetchCampaigns, fetchProfiles]);

  // ── Handlers ────────────────────────────────────────────────

  const handleDelete = async (id: string, name: string) => {
    if (
      !confirm(
        `Delete campaign "${name}"? This will also cancel any scheduled future runs.`,
      )
    ) {
      return;
    }

    try {
      await deleteCampaign(id);
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      toast.success(`Campaign "${name}" deleted`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete campaign',
      );
    }
  };

  const handleCreated = (campaign: Campaign) => {
    setCampaigns((prev) => [campaign, ...prev]);
  };

  // ── Render ──────────────────────────────────────────────────

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            OUTBOUND CAMPAIGNS
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            AUTOMATED AI VOICE OUTREACH SCHEDULERS
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchCampaigns()}
            disabled={loading}
            className="font-display text-xs tracking-wider border-border/50"
          >
            <RefreshCw
              className={cn('mr-2 h-3.5 w-3.5', loading && 'animate-spin')}
            />
            REFRESH
          </Button>
          <Button
            size="sm"
            onClick={() => setSheetOpen(true)}
            className="font-display text-xs tracking-wider"
          >
            <Plus className="mr-2 h-3.5 w-3.5" />
            CREATE CAMPAIGN
          </Button>
        </div>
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
              onClick={() => void fetchCampaigns()}
              className="font-display text-xs tracking-wider"
            >
              RETRY
            </Button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && campaigns.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Megaphone className="h-12 w-12 text-muted-foreground/20" />
          <p className="font-display text-xs tracking-widest text-muted-foreground">
            NO CAMPAIGNS CREATED YET
          </p>
          <p className="max-w-md font-mono text-xs text-muted-foreground/60 text-center leading-relaxed">
            Create your first outbound AI voice campaign to start reaching leads
            automatically.
          </p>
          <Button
            size="sm"
            onClick={() => setSheetOpen(true)}
            className="mt-2 font-display text-xs tracking-wider"
          >
            <Plus className="mr-2 h-3.5 w-3.5" />
            CREATE FIRST CAMPAIGN
          </Button>
        </div>
      )}

      {/* Campaign Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <SkeletonCards />}

        {!loading &&
          campaigns.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              onDelete={handleDelete}
            />
          ))}
      </div>

      {/* Create Campaign Sheet */}
      <CreateCampaignSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        profiles={profiles}
        profilesLoading={profilesLoading}
        onCreated={handleCreated}
      />
    </div>
  );
}
