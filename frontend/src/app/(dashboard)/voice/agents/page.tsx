'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import {
  Bot,
  Plus,
  Trash2,
  Edit3,
  Star,
  RefreshCw,
  Loader2,
  AlertTriangle,
  Shield,
  Save,
} from 'lucide-react';

import {
  getAgentProfiles,
  createAgentProfile,
  updateAgentProfile,
  deleteAgentProfile,
  setDefaultProfile,
  type AgentProfile,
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

// ── Static Constants ─────────────────────────────────────────

const GEMINI_VOICES = ['Aoede', 'Charon', 'Fenrir', 'Kore', 'Puck'] as const;

const GEMINI_MODELS = [
  { value: 'gemini-3.1-flash-live-preview', label: 'Flash (Fastest)' },
  { value: 'gemini-3.1-pro-live-preview', label: 'Pro (Advanced)' },
] as const;

const AVAILABLE_TOOLS = [
  { id: 'transfer_call', label: 'Transfer Call', description: 'Allows call forward hand-offs' },
  { id: 'book_appointment', label: 'Book Appointment', description: 'Connects calendar booking tools' },
] as const;

// ── Helpers ──────────────────────────────────────────────────

function parseEnabledTools(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

function serializeTools(tools: string[]): string {
  return JSON.stringify(tools);
}

function truncateText(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max) + '…';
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

// ── Skeleton Cards ───────────────────────────────────────────

function SkeletonCards() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i} className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="p-5 space-y-4">
            <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
            <div className="h-8 w-full animate-pulse rounded bg-muted" />
            <div className="flex gap-2">
              <div className="h-8 w-20 animate-pulse rounded bg-muted" />
              <div className="h-8 w-16 animate-pulse rounded bg-muted" />
            </div>
          </CardContent>
        </Card>
      ))}
    </>
  );
}

// ── Profile Card ─────────────────────────────────────────────

function ProfileCard({
  profile,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  profile: AgentProfile;
  onEdit: (p: AgentProfile) => void;
  onDelete: (p: AgentProfile) => void;
  onSetDefault: (p: AgentProfile) => void;
}) {
  const tools = parseEnabledTools(profile.enabled_tools);
  const isDefault = profile.is_default === 1;

  return (
    <Card
      className={cn(
        'group border-border/50 bg-card/50 backdrop-blur-sm transition-colors',
        isDefault
          ? 'border-accent/40 hover:border-accent/60'
          : 'hover:border-primary/30',
      )}
    >
      <CardContent className="p-5 space-y-4">
        {/* Name + Default Badge */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-sm font-bold tracking-wider text-foreground uppercase leading-tight">
            {profile.name}
          </h3>
          {isDefault && (
            <Badge
              variant="outline"
              className="font-mono text-[10px] tracking-wider uppercase bg-accent/15 text-accent border-accent/30 shrink-0"
            >
              <Shield className="mr-1 h-2.5 w-2.5" />
              DEFAULT PERSONA
            </Badge>
          )}
        </div>

        {/* Voice & Model */}
        <div className="rounded-md border border-border/30 bg-muted/20 px-3 py-2">
          <p className="font-mono text-[11px] text-foreground tracking-wide">
            {profile.voice}{' '}
            <span className="text-muted-foreground">(TTS)</span>
            {' / '}
            <span className="text-primary/80">{profile.model}</span>
          </p>
        </div>

        {/* System Prompt Excerpt */}
        {profile.system_prompt ? (
          <p className="font-mono text-xs text-muted-foreground leading-relaxed bg-muted/10 rounded px-3 py-2 border border-border/20">
            {truncateText(profile.system_prompt, 120)}
          </p>
        ) : (
          <p className="font-mono text-[10px] text-muted-foreground/40 italic tracking-wide">
            NO SYSTEM PROMPT CONFIGURED
          </p>
        )}

        {/* Tools Badges */}
        <div className="flex flex-wrap gap-1.5">
          {tools.length > 0 ? (
            tools.map((tool) => (
              <Badge
                key={tool}
                variant="outline"
                className="font-mono text-[10px] tracking-wider bg-primary/5 text-primary/80 border-primary/10"
              >
                {tool}
              </Badge>
            ))
          ) : (
            <span className="font-mono text-[10px] text-muted-foreground/40 tracking-wide">
              NO TOOLS ENABLED
            </span>
          )}
        </div>

        {/* Created Date */}
        <p className="font-mono text-[10px] text-muted-foreground/50">
          CREATED {formatDate(profile.created_at)}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          {!isDefault && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onSetDefault(profile)}
              className="font-display text-xs tracking-wider border-accent/30 text-accent hover:bg-accent/10 hover:text-accent"
            >
              <Star className="mr-1.5 h-3 w-3" />
              SET DEFAULT
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(profile)}
            className="font-display text-xs tracking-wider border-border/50"
          >
            <Edit3 className="mr-1.5 h-3 w-3" />
            EDIT
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(profile)}
            disabled={isDefault}
            className={cn(
              'h-8 w-8 p-0 text-muted-foreground',
              isDefault
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:text-destructive hover:bg-destructive/10',
            )}
            title={
              isDefault
                ? 'Cannot delete the active default profile. Set another profile as default first.'
                : 'Delete profile'
            }
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="sr-only">Delete profile</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Profile Form Sheet ───────────────────────────────────────

interface ProfileFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingProfile: AgentProfile | null;
  onSaved: () => void;
}

function ProfileFormSheet({
  open,
  onOpenChange,
  editingProfile,
  onSaved,
}: ProfileFormSheetProps) {
  const isEditMode = editingProfile !== null;

  // Form state
  const [name, setName] = useState('');
  const [voice, setVoice] = useState<string>(GEMINI_VOICES[0]);
  const [model, setModel] = useState<string>(GEMINI_MODELS[0].value);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [enabledTools, setEnabledTools] = useState<string[]>([]);
  const [isDefault, setIsDefault] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Populate form when editingProfile changes or sheet opens
  useEffect(() => {
    if (open && editingProfile) {
      setName(editingProfile.name);
      setVoice(editingProfile.voice);
      setModel(editingProfile.model);
      setSystemPrompt(editingProfile.system_prompt ?? '');
      setEnabledTools(parseEnabledTools(editingProfile.enabled_tools));
      setIsDefault(editingProfile.is_default === 1);
    } else if (open && !editingProfile) {
      // Reset for create mode
      setName('');
      setVoice(GEMINI_VOICES[0]);
      setModel(GEMINI_MODELS[0].value);
      setSystemPrompt('');
      setEnabledTools([]);
      setIsDefault(false);
    }
  }, [open, editingProfile]);

  const toggleTool = (toolId: string) => {
    setEnabledTools((prev) =>
      prev.includes(toolId) ? prev.filter((t) => t !== toolId) : [...prev, toolId],
    );
  };

  const canSubmit = name.trim().length > 0 && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);

    const payload = {
      name: name.trim(),
      voice,
      model,
      system_prompt: systemPrompt.trim() || null,
      enabled_tools: serializeTools(enabledTools),
      is_default: isDefault,
    };

    try {
      if (isEditMode) {
        await updateAgentProfile(editingProfile.id, payload);
        toast.success(`Profile "${name.trim()}" updated successfully`);
      } else {
        await createAgentProfile(payload);
        toast.success(`Profile "${name.trim()}" created successfully`);
      }
      onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : `Failed to ${isEditMode ? 'update' : 'create'} profile`,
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
            {isEditMode ? 'Edit Persona' : 'Create Persona'}
          </SheetTitle>
          <SheetDescription className="font-mono text-xs tracking-wide text-muted-foreground">
            {isEditMode
              ? `MODIFYING AGENT PROFILE: ${editingProfile.name.toUpperCase()}`
              : 'CONFIGURE A NEW VOICE AGENT PERSONA'}
          </SheetDescription>
        </SheetHeader>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Profile Name */}
          <div className="space-y-2">
            <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
              Profile Name *
            </Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Admissions Desk Assistant"
              className="font-mono text-sm bg-background/60"
            />
          </div>

          {/* Voice & Model Row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Voice Select */}
            <div className="space-y-2">
              <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
                Voice
              </Label>
              <Select value={voice} onValueChange={setVoice}>
                <SelectTrigger className="w-full font-mono text-sm bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GEMINI_VOICES.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Model Select */}
            <div className="space-y-2">
              <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
                Live Model
              </Label>
              <Select value={model} onValueChange={setModel}>
                <SelectTrigger className="w-full font-mono text-sm bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GEMINI_MODELS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* System Instructions */}
          <div className="space-y-2">
            <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
              System Instructions
            </Label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="Define personality commands, guardrails, and behavioral parameters for this persona…"
              rows={6}
              className={cn(
                'w-full resize-none rounded-md border border-border/40',
                'bg-muted/30 px-3 py-2',
                'font-mono text-xs text-foreground placeholder:text-muted-foreground/40',
                'focus:outline-none focus:ring-1 focus:ring-ring/50 focus:border-ring',
                'transition-colors leading-relaxed',
              )}
            />
          </div>

          {/* Enabled Tools */}
          <div className="space-y-3">
            <Label className="font-display text-[10px] tracking-widest text-muted-foreground/80 uppercase">
              Enabled Tools
            </Label>
            <div className="space-y-2">
              {AVAILABLE_TOOLS.map((tool) => {
                const checked = enabledTools.includes(tool.id);
                return (
                  <label
                    key={tool.id}
                    className={cn(
                      'flex items-start gap-3 rounded-md border px-3 py-2.5 cursor-pointer transition-colors',
                      checked
                        ? 'border-primary/30 bg-primary/5'
                        : 'border-border/30 bg-muted/10 hover:border-border/50',
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTool(tool.id)}
                      className="mt-0.5 h-3.5 w-3.5 rounded border-border accent-primary"
                    />
                    <div className="space-y-0.5">
                      <p className="font-display text-xs font-bold tracking-wider text-foreground uppercase">
                        {tool.label}
                      </p>
                      <p className="font-mono text-[10px] text-muted-foreground/70">
                        {tool.description}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* System Default Checkbox */}
          <label className="flex items-center gap-3 rounded-md border border-accent/20 bg-accent/5 px-3 py-3 cursor-pointer transition-colors hover:border-accent/40">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-border accent-accent"
            />
            <div className="space-y-0.5">
              <p className="font-display text-xs font-bold tracking-wider text-foreground uppercase">
                Set as System Default
              </p>
              <p className="font-mono text-[10px] text-muted-foreground/70">
                All new outbound calls will use this profile unless overridden
              </p>
            </div>
          </label>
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
                {isEditMode ? 'SAVING…' : 'CREATING…'}
              </>
            ) : (
              <>
                <Save className="mr-2 h-3.5 w-3.5" />
                {isEditMode ? 'SAVE CHANGES' : 'CREATE PERSONA'}
              </>
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// ── Main Page ─────────────────────────────────────────────────

export default function AgentProfilesPage() {
  const [profiles, setProfiles] = useState<AgentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dialog state
  const [editingProfile, setEditingProfile] = useState<AgentProfile | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // ── Fetch Profiles ──────────────────────────────────────────

  const fetchProfiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAgentProfiles();
      setProfiles(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load agent profiles',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProfiles();
  }, [fetchProfiles]);

  // ── Handlers ────────────────────────────────────────────────

  const handleCreate = () => {
    setEditingProfile(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (profile: AgentProfile) => {
    setEditingProfile(profile);
    setIsDialogOpen(true);
  };

  const handleDelete = async (profile: AgentProfile) => {
    if (profile.is_default === 1) {
      toast.error('Cannot delete the active default profile. Set another profile as default first.');
      return;
    }

    if (
      !confirm(
        `Delete agent profile "${profile.name}"? This action cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      await deleteAgentProfile(profile.id);
      setProfiles((prev) => prev.filter((p) => p.id !== profile.id));
      toast.success(`Profile "${profile.name}" deleted`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete profile',
      );
    }
  };

  const handleSetDefault = async (profile: AgentProfile) => {
    try {
      await setDefaultProfile(profile.id);
      toast.success(`"${profile.name}" is now the default voice persona`);
      // Refetch full list to sync all cards (previous default loses badge)
      void fetchProfiles();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to set default profile',
      );
    }
  };

  const handleSaved = () => {
    // Refetch to stay in sync with backend
    void fetchProfiles();
  };

  // ── Render ──────────────────────────────────────────────────

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            AGENT PROFILES
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            MANAGE CUSTOM VOICE PERSONAS &amp; CORE BEHAVIOR RULES
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchProfiles()}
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
            onClick={handleCreate}
            className="font-display text-xs tracking-wider"
          >
            <Plus className="mr-2 h-3.5 w-3.5" />
            CREATE PERSONA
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
              onClick={() => void fetchProfiles()}
              className="font-display text-xs tracking-wider"
            >
              RETRY
            </Button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && profiles.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Bot className="h-12 w-12 text-muted-foreground/20" />
          <p className="font-display text-xs tracking-widest text-muted-foreground">
            NO VOICE PERSONAS REGISTERED YET
          </p>
          <p className="max-w-md font-mono text-xs text-muted-foreground/60 text-center leading-relaxed">
            Outbound calls will fall back to system settings default rules.
            Create a persona to customize voice, model, and behavior.
          </p>
          <Button
            size="sm"
            onClick={handleCreate}
            className="mt-2 font-display text-xs tracking-wider"
          >
            <Plus className="mr-2 h-3.5 w-3.5" />
            CREATE FIRST PERSONA
          </Button>
        </div>
      )}

      {/* Profile Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <SkeletonCards />}

        {!loading &&
          profiles.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onSetDefault={handleSetDefault}
            />
          ))}
      </div>

      {/* Profile Form Sheet */}
      <ProfileFormSheet
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        editingProfile={editingProfile}
        onSaved={handleSaved}
      />
    </div>
  );
}
