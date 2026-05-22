'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import {
  Save,
  RotateCcw,
  Loader2,
  AlertTriangle,
  RefreshCw,
  FileText,
  Tag,
  BookOpen,
  AlertCircle,
} from 'lucide-react';
import { Dialog as AlertDialogPrimitive } from 'radix-ui';

import { getPrompt, savePrompt, resetPrompt } from '@/lib/voice-api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

// ── Injectable Tags Reference ─────────────────────────────────

const INJECTABLE_TAGS = [
  {
    tag: '[lead_name]',
    description: "Replaced with the lead's name during the call",
  },
  {
    tag: '[business_name]',
    description: 'Replaced with the scraped business name',
  },
  {
    tag: '[service_type]',
    description: 'Replaced with the targeted service type (e.g., "HVAC maintenance")',
  },
] as const;

// ── Behavioral Stages Reference ───────────────────────────────

const BEHAVIORAL_STAGES = [
  { step: '01', label: 'GREETING', desc: 'Introduce with a warm, professional tone using [lead_name].' },
  { step: '02', label: 'QUALIFY NEEDS', desc: 'Ask open questions about their business pain points.' },
  { step: '03', label: 'PITCH OFFER', desc: 'Present the service value clearly for [service_type].' },
  { step: '04', label: 'BOOK DATE', desc: 'Guide toward a specific appointment date and time.' },
  { step: '05', label: 'CALENDAR TOOL', desc: 'Execute book_appointment tool to confirm the slot.' },
  { step: '06', label: 'CLOSE CALL', desc: 'Summarize next steps and end the call politely.' },
] as const;

// ── Reset Confirmation Modal ───────────────────────────────────
// Built on Radix Dialog primitive (same dependency Sheet uses)

interface ResetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  resetting: boolean;
}

function ResetConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  resetting,
}: ResetDialogProps) {
  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialogPrimitive.Portal>
        {/* Overlay */}
        <AlertDialogPrimitive.Overlay
          className={cn(
            'fixed inset-0 z-50 bg-black/60 backdrop-blur-sm',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0',
          )}
        />
        {/* Content */}
        <AlertDialogPrimitive.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2',
            'w-full max-w-md rounded-lg border border-destructive/30',
            'bg-card shadow-xl',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
            'p-6 space-y-4',
          )}
        >
          {/* Icon + Title */}
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/15">
              <AlertCircle className="h-5 w-5 text-destructive" />
            </div>
            <div className="space-y-1">
              <AlertDialogPrimitive.Title className="font-display text-sm font-bold tracking-wider text-foreground uppercase">
                Restore Factory Default?
              </AlertDialogPrimitive.Title>
              <AlertDialogPrimitive.Description className="font-mono text-xs text-muted-foreground leading-relaxed">
                This will erase your custom prompt and revert to the original
                system instructions. This action cannot be undone.
              </AlertDialogPrimitive.Description>
            </div>
          </div>

          <Separator className="border-border/30" />

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <AlertDialogPrimitive.Close asChild>
              <Button
                variant="outline"
                size="sm"
                className="font-display text-xs tracking-wider"
                disabled={resetting}
              >
                CANCEL
              </Button>
            </AlertDialogPrimitive.Close>
            <Button
              variant="destructive"
              size="sm"
              onClick={onConfirm}
              disabled={resetting}
              className="font-display text-xs tracking-wider"
            >
              {resetting ? (
                <>
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  RESETTING…
                </>
              ) : (
                <>
                  <RotateCcw className="mr-2 h-3.5 w-3.5" />
                  RESTORE DEFAULT
                </>
              )}
            </Button>
          </div>
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}

// ── Main Page ─────────────────────────────────────────────────

export default function SystemPromptPage() {
  const [promptText, setPromptText] = useState('');
  const [isCustom, setIsCustom] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  // Track original text to detect unsaved changes
  const originalTextRef = useRef('');
  const hasChanges = promptText !== originalTextRef.current;

  // ── Fetch Prompt ────────────────────────────────────────────

  const fetchPrompt = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPrompt();
      setPromptText(data.prompt);
      setIsCustom(data.is_custom);
      originalTextRef.current = data.prompt;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load system prompt',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPrompt();
  }, [fetchPrompt]);

  // ── Save Handler ────────────────────────────────────────────

  const handleSave = async () => {
    if (!promptText.trim() || saving) return;
    setSaving(true);
    try {
      await savePrompt(promptText);
      setIsCustom(true);
      originalTextRef.current = promptText;
      toast.success('System prompt saved successfully');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save system prompt',
      );
    } finally {
      setSaving(false);
    }
  };

  // ── Reset Handler ────────────────────────────────────────────

  const handleResetConfirm = async () => {
    setResetting(true);
    try {
      const response = await resetPrompt();
      setPromptText(response.prompt);
      setIsCustom(false);
      originalTextRef.current = response.prompt;
      setResetDialogOpen(false);
      toast.success('Prompt restored to factory default');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to reset system prompt',
      );
    } finally {
      setResetting(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            SYSTEM PROMPT
          </h1>
          <p className="font-mono text-xs tracking-wide text-muted-foreground">
            GLOBAL CONVERSATIONAL AGENT INSTRUCTIONS &amp; OBJECTIVES
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Status Badge */}
          {!loading && !error && (
            isCustom ? (
              <Badge
                variant="outline"
                className="font-mono text-[10px] tracking-wider uppercase bg-primary/10 text-primary border-primary/30"
              >
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-primary" />
                CUSTOM OVERRIDE ACTIVE
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="font-mono text-[10px] tracking-wider uppercase bg-muted/30 text-muted-foreground border-muted/50"
              >
                FACTORY DEFAULT ACTIVE
              </Badge>
            )
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchPrompt()}
            disabled={loading}
            className="font-display text-xs tracking-wider border-border/50"
          >
            <RefreshCw
              className={cn('mr-2 h-3.5 w-3.5', loading && 'animate-spin')}
            />
            REFRESH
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
              onClick={() => void fetchPrompt()}
              className="font-display text-xs tracking-wider"
            >
              RETRY
            </Button>
          </div>
        </div>
      )}

      {/* Double-Column Workspace */}
      {!error && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Left Column: Editor (2/3 width) ── */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5 text-muted-foreground/60" />
              <span className="font-display text-[10px] tracking-widest text-muted-foreground uppercase">
                Prompt Editor
              </span>
              {hasChanges && !loading && (
                <Badge
                  variant="outline"
                  className="font-mono text-[10px] tracking-wider bg-primary/10 text-primary border-primary/30"
                >
                  UNSAVED CHANGES
                </Badge>
              )}
            </div>

            {/* Textarea */}
            {loading ? (
              <div className="h-[580px] rounded border border-border/40 bg-black/40 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-6 w-6 animate-spin text-primary/60" />
                  <p className="font-mono text-xs text-muted-foreground tracking-wide">
                    LOADING SYSTEM PROMPT…
                  </p>
                </div>
              </div>
            ) : (
              <textarea
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                spellCheck={false}
                className={cn(
                  'w-full h-[580px] resize-none rounded border',
                  'border-border/40 bg-black/40',
                  'font-mono text-sm leading-relaxed text-foreground',
                  'placeholder:text-muted-foreground/30',
                  'p-4 outline-none',
                  'focus:border-accent/80 focus:ring-0',
                  'transition-colors duration-150',
                )}
                placeholder="Enter system prompt instructions…"
              />
            )}

            {/* Character Counter */}
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-muted-foreground">
                {promptText.length.toLocaleString()} characters
              </span>
              {!loading && (
                <span className="font-mono text-[10px] text-muted-foreground/50">
                  {promptText.split('\n').length} lines
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              <Button
                size="sm"
                onClick={() => void handleSave()}
                disabled={saving || loading || !promptText.trim()}
                className="font-display text-xs tracking-wider"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                    SAVING…
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-3.5 w-3.5" />
                    SAVE CONFIGURATION
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setResetDialogOpen(true)}
                disabled={saving || loading || resetting}
                className="font-display text-xs tracking-wider border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <RotateCcw className="mr-2 h-3.5 w-3.5" />
                RESTORE FACTORY DEFAULT
              </Button>
            </div>
          </div>

          {/* ── Right Column: Guide (1/3 width) ── */}
          <div className="lg:col-span-1">
            <Card className="bg-card/30 border-border/30 h-[580px] overflow-y-auto">
              <CardContent className="p-6 space-y-6">
                {/* Injectable Tags */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Tag className="h-3.5 w-3.5 text-primary/60" />
                    <h3 className="font-display text-[11px] font-bold tracking-widest text-foreground uppercase">
                      Injectable Tags
                    </h3>
                  </div>
                  <p className="font-mono text-[10px] text-muted-foreground/70 leading-relaxed">
                    The backend substitutes these tokens at runtime for each call:
                  </p>
                  <div className="space-y-3">
                    {INJECTABLE_TAGS.map(({ tag, description }) => (
                      <div key={tag} className="space-y-1">
                        <code className="bg-muted px-2 py-0.5 rounded text-xs font-mono text-foreground">
                          {tag}
                        </code>
                        <p className="font-mono text-[10px] text-muted-foreground/70 pl-1 leading-relaxed">
                          {description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator className="border-border/20" />

                {/* Behavioral Stages */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-3.5 w-3.5 text-accent/60" />
                    <h3 className="font-display text-[11px] font-bold tracking-widest text-foreground uppercase">
                      Behavioral Directives
                    </h3>
                  </div>
                  <p className="font-mono text-[10px] text-muted-foreground/70 leading-relaxed">
                    Outline these conversational stages for optimal agent
                    performance:
                  </p>
                  <div className="space-y-2.5">
                    {BEHAVIORAL_STAGES.map(({ step, label, desc }) => (
                      <div key={step} className="flex items-start gap-2.5">
                        <span className="font-mono text-[10px] text-primary/50 shrink-0 pt-0.5 w-5">
                          {step}
                        </span>
                        <div className="space-y-0.5">
                          <p className="font-display text-[10px] font-bold tracking-wider text-foreground uppercase">
                            {label}
                          </p>
                          <p className="font-mono text-[10px] text-muted-foreground/60 leading-relaxed">
                            {desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator className="border-border/20" />

                {/* Quick Tips */}
                <div className="space-y-2">
                  <h3 className="font-display text-[11px] font-bold tracking-widest text-foreground uppercase">
                    Tips
                  </h3>
                  <ul className="space-y-1.5">
                    {[
                      'Be explicit about call objectives in the first paragraph.',
                      'Instruct the agent to stay on topic and not reveal it is AI unless asked.',
                      'Define hard stop rules: never discuss pricing unless prompted.',
                      'Specify fallback behavior when call goes off-script.',
                    ].map((tip, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1 w-1 rounded-full bg-primary/40 shrink-0" />
                        <p className="font-mono text-[10px] text-muted-foreground/60 leading-relaxed">
                          {tip}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Reset Confirmation Dialog */}
      <ResetConfirmDialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        onConfirm={() => void handleResetConfirm()}
        resetting={resetting}
      />
    </div>
  );
}
