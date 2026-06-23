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
  AlertCircle,
  HelpCircle,
  Code2,
  CheckCircle,
} from 'lucide-react';
import { Dialog as AlertDialogPrimitive } from 'radix-ui';

import { createClientSupabaseClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

// ── Default Hardcoded Prompt ──────────────────────────────────
const DEFAULT_OUTREACH_PROMPT = `You are an outreach specialist for a web design agency.
Your job is to write a concise, personalized cold outreach message for a business that does NOT have a website.
Rules:
- Maximum 80 words
- Sound human and conversational, not salesy
- Mention one specific detail about the business (name, category, or location)
- Explain the specific value a website would bring THEM
- End with a soft call-to-action
- Do NOT use hollow phrases like "in today's digital age" or "take your business to the next level"
Respond with a JSON object only, no markdown or extra text. Schema:
{"message": "<personalized outreach message under 80 words>"}`;

// ── Runtime Context Reference ──────────────────────────────────
const RUNTIME_CONTEXT_FIELDS = [
  {
    field: 'Business Name',
    desc: 'The official name of the target business (e.g. "Joe\'s Plumbing").',
  },
  {
    field: 'Business Type / Category',
    desc: 'Scraped business category or type (e.g. "Plumber", "Interior Designer").',
  },
  {
    field: 'Rating & Reviews',
    desc: 'The Google Maps rating and number of reviews to personalize praise or optimization opportunities.',
  },
  {
    field: 'Contact Info Status',
    desc: 'Availability of email and phone numbers.',
  },
  {
    field: 'Social Media Status',
    desc: 'Links/presence of Facebook, Instagram, or LinkedIn profiles.',
  },
  {
    field: 'Address',
    desc: 'Physical location/city to establish local relevance.',
  },
] as const;

// ── Reset Confirmation Dialog ─────────────────────────────────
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
            'bg-card p-6 shadow-xl space-y-4',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          )}
        >
          {/* Title and Description */}
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/15">
              <AlertCircle className="h-5 w-5 text-destructive" />
            </div>
            <div className="space-y-1">
              <AlertDialogPrimitive.Title className="font-display text-sm font-bold tracking-wider text-foreground uppercase">
                Restore Factory Default?
              </AlertDialogPrimitive.Title>
              <AlertDialogPrimitive.Description className="font-mono text-xs text-muted-foreground leading-relaxed">
                This will reset the database prompt back to the default outreach instructions. Your current custom prompt will be overwritten.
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
                  RESTORING…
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

// ── Main Page Component ───────────────────────────────────────
export default function OutreachPromptPage() {
  const [promptText, setPromptText] = useState('');
  const [isCustom, setIsCustom] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const originalTextRef = useRef('');
  const hasChanges = promptText !== originalTextRef.current;

  // ── Fetch Operations ────────────────────────────────────────
  const fetchPrompt = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClientSupabaseClient();
      const { data, error } = await supabase
        .from('outreach_settings')
        .select('value')
        .eq('key', 'system_prompt')
        .maybe_single();

      if (error) {
        throw new Error(error.message);
      }

      if (data && data.value) {
        setPromptText(data.value);
        setIsCustom(data.value !== DEFAULT_OUTREACH_PROMPT);
        originalTextRef.current = data.value;
      } else {
        setPromptText(DEFAULT_OUTREACH_PROMPT);
        setIsCustom(false);
        originalTextRef.current = DEFAULT_OUTREACH_PROMPT;
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to fetch outreach settings'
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
      const supabase = createClientSupabaseClient();
      const { error } = await supabase.from('outreach_settings').upsert({
        key: 'system_prompt',
        value: promptText,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        throw new Error(error.message);
      }

      setIsCustom(promptText !== DEFAULT_OUTREACH_PROMPT);
      originalTextRef.current = promptText;
      toast.success('Outreach system prompt saved successfully');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save system prompt'
      );
    } finally {
      setSaving(false);
    }
  };

  // ── Revert Handler ──────────────────────────────────────────
  const handleResetConfirm = async () => {
    setResetting(true);
    try {
      const supabase = createClientSupabaseClient();
      const { error } = await supabase.from('outreach_settings').upsert({
        key: 'system_prompt',
        value: DEFAULT_OUTREACH_PROMPT,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        throw new Error(error.message);
      }

      setPromptText(DEFAULT_OUTREACH_PROMPT);
      setIsCustom(false);
      originalTextRef.current = DEFAULT_OUTREACH_PROMPT;
      setResetDialogOpen(false);
      toast.success('Prompt restored to default outreach settings');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to reset system prompt'
      );
    } finally {
      setResetting(false);
    }
  };

  // Character and Line calculations
  const characterCount = promptText.length;
  const lineCount = promptText.split('\n').length;

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            OUTREACH PROMPT
          </h1>
          <p className="font-mono text-xs tracking-wide text-muted-foreground">
            CUSTOM DIRECTIVES FOR COLD OUTBOUND COPY MESSAGE GENERATION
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
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                CUSTOM PROMPT ACTIVE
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
            className="font-display text-xs tracking-wider border-border/50 bg-background/50 hover:bg-background"
          >
            <RefreshCw
              className={cn('mr-2 h-3.5 w-3.5', loading && 'animate-spin')}
            />
            REFRESH
          </Button>
        </div>
      </div>

      {/* Error state alert */}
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

      {/* Double Column Layout */}
      {!error && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Editor (2/3 width) */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5 text-muted-foreground/60" />
              <span className="font-display text-[10px] tracking-widest text-muted-foreground uppercase">
                System Prompt Template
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

            {loading ? (
              <div className="h-[550px] rounded border border-border/40 bg-muted/5 backdrop-blur-sm flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <p className="font-mono text-xs text-muted-foreground tracking-wide">
                    FETCHING FROM DATABASE...
                  </p>
                </div>
              </div>
            ) : (
              <textarea
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                disabled={saving}
                spellCheck={false}
                className={cn(
                  'w-full h-[550px] resize-none rounded border',
                  'font-mono text-xs leading-relaxed text-foreground',
                  'bg-muted/10 border-border/50 focus:ring-1 focus:ring-primary focus:border-primary outline-none',
                  'p-4 transition-all duration-200 backdrop-blur-sm',
                  saving && 'opacity-60 cursor-not-allowed'
                )}
                placeholder="Write system prompt rules..."
              />
            )}

            {/* Metrics */}
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-muted-foreground">
                {characterCount.toLocaleString()} characters
              </span>
              {!loading && (
                <span className="font-mono text-[10px] text-muted-foreground/50">
                  {lineCount} lines
                </span>
              )}
            </div>

            {/* Controls */}
            <div className="flex items-center gap-3 pt-1">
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

          {/* Right Column: Schema Instructions & Variables */}
          <div className="lg:col-span-1 space-y-6">
            {/* Guide Card */}
            <Card className="bg-card/30 border-border/30 backdrop-blur-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2 text-primary">
                  <HelpCircle className="h-4 w-4" />
                  <CardTitle className="font-display text-xs font-bold tracking-widest uppercase">
                    Role of System Prompt
                  </CardTitle>
                </div>
                <CardDescription className="font-mono text-[10px] text-muted-foreground leading-relaxed mt-1">
                  This prompt controls the AI Outreach Copywriter agent when drafting cold outbound messages for Leads flagged in the Pipeline.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-zinc-300 font-mono text-[11px] leading-relaxed">
                <div className="space-y-2">
                  <p>
                    The copywriter operates on a specialized task: writing personalized messages to local businesses with no website.
                  </p>
                  <p>
                    By modifying this template, you can customize the rules, word limits, tone, and arguments to match your agency branding or current campaigns.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Warning Schema Card */}
            <Card className="bg-destructive/5 border-destructive/20 backdrop-blur-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <CardTitle className="font-display text-xs font-bold tracking-widest uppercase">
                    JSON Schema Warning
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 font-mono text-[10px] leading-relaxed text-zinc-400">
                <p>
                  The AI processing script expects the LLM response to be a strict <span className="text-foreground font-semibold">JSON object</span> matching this structure:
                </p>
                <pre className="bg-black/40 border border-border/30 rounded p-2 text-emerald-400 overflow-x-auto text-[10px]">
                  {`{\n  "message": "<your_message_here>"\n}`}
                </pre>
                <div className="flex items-start gap-1.5 mt-2 text-destructive/90">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <p>
                    If the instructions fail to demand this JSON structure, the backend processor will fail to parse responses, causing pipeline execution errors.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Context Fields Card */}
            <Card className="bg-card/30 border-border/30 backdrop-blur-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2 text-accent">
                  <Code2 className="h-4 w-4 text-primary" />
                  <CardTitle className="font-display text-xs font-bold tracking-widest uppercase">
                    Lead Context Variables
                  </CardTitle>
                </div>
                <CardDescription className="font-mono text-[10px] text-muted-foreground mt-1">
                  The backend automatically gathers and appends this context for the AI agent in the User Prompt message:
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {RUNTIME_CONTEXT_FIELDS.map(({ field, desc }) => (
                    <div key={field} className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle className="h-3 w-3 text-primary/70" />
                        <span className="font-display text-[10px] font-bold text-foreground uppercase tracking-wide">
                          {field}
                        </span>
                      </div>
                      <p className="font-mono text-[10px] text-muted-foreground/70 pl-4.5 leading-relaxed">
                        {desc}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      <ResetConfirmDialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        onConfirm={() => void handleResetConfirm()}
        resetting={resetting}
      />
    </div>
  );
}
