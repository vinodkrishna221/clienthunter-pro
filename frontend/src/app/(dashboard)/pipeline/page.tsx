'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useUsageReporter } from '@/hooks/useUsageReporter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Radar,
  Bot,
  Globe,
  Send,
  AlertTriangle,
  RefreshCw,
  FastForward,
} from 'lucide-react';
import { createClientSupabaseClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { loadSettings } from '@/settings/settings-manager';
import { toast } from 'sonner';

enum Stage {
  IDLE = 'idle',
  SCRAPING = 'scraping',
  AI = 'ai',
  PREVIEW = 'preview',
  OUTBOUND = 'outbound',
  COMPLETE = 'complete',
}

function getStageConfig(stage: Stage): { label: string; icon: React.ElementType; color: string } {
  switch (stage) {
    case Stage.IDLE:
      return { label: 'READY', icon: Radar, color: 'text-muted-foreground' };
    case Stage.SCRAPING:
      return { label: 'SCRAPING', icon: Globe, color: 'text-primary' };
    case Stage.AI:
      return { label: 'AI PROCESSING', icon: Bot, color: 'text-purple-400' };
    case Stage.PREVIEW:
      return { label: 'DEPLOYING', icon: Globe, color: 'text-blue-400' };
    case Stage.OUTBOUND:
      return { label: 'SENDING', icon: Send, color: 'text-accent' };
    case Stage.COMPLETE:
      return { label: 'COMPLETE', icon: CheckCircle2, color: 'text-accent' };
    default:
      return { label: 'READY', icon: Radar, color: 'text-muted-foreground' };
  }
}

export default function PipelinePage() {
  const [location, setLocation] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [stage, setStage] = useState<Stage>(Stage.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [counts, setCounts] = useState({
    scraped: 0,
    scored: 0,
    ready: 0,
    sent: 0,
    failed: 0,
  });
  const [runId, setRunId] = useState<string | null>(null);

  const { reportUsage } = useUsageReporter();
  const reportedScrapedRef = useRef(0);
  const reportedSentRef = useRef(0);

  // ── Duplicate-run dialog state ───────────────────────────────────────────
  const [showConfirm, setShowConfirm] = useState(false);
  const [existingCount, setExistingCount] = useState(0);
  const [pendingVariables, setPendingVariables] = useState<Record<string, string>>({});

  const pollProgress = useCallback(async () => {
    const supabase = createClientSupabaseClient();

    const [
      { count: newCount },
      { count: scoredCount },
      { count: readyCount },
      { count: sentCount },
      { count: failedCount },
    ] = await Promise.all([
      supabase.from('leads').select('*', { count: 'exact', head: true }).eq('status', 'new'),
      supabase.from('leads').select('*', { count: 'exact', head: true }).eq('status', 'scored'),
      supabase.from('leads').select('*', { count: 'exact', head: true }).eq('status', 'ready_to_send'),
      supabase.from('leads').select('*', { count: 'exact', head: true }).eq('status', 'sent'),
      supabase.from('leads').select('*', { count: 'exact', head: true }).eq('status', 'failed'),
    ]);

    const scraped = newCount ?? 0;
    const scored = scoredCount ?? 0;
    const ready = readyCount ?? 0;
    const sent = sentCount ?? 0;
    const failed = failedCount ?? 0;

    setCounts({ scraped, scored, ready, sent, failed });

    if (runId) {
      const settings = loadSettings();
      const variables = settings.reduce((acc, curr) => {
        if (curr.value && /^[A-Z_][A-Z0-9_]*$/.test(curr.key)) {
          acc[curr.key] = curr.value;
        }
        return acc;
      }, {} as Record<string, string>);

      const statusRes = await fetch(`/pipeline-api/pipeline/status/${runId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variables }),
      });
      const pipelineRun = await statusRes.json();

      if (pipelineRun && !pipelineRun.error) {
        let mappedStage = Stage.SCRAPING;
        switch (pipelineRun.stage) {
          case 'scraping':
          case 'processing_webhook':
            mappedStage = Stage.SCRAPING;
            break;
          case 'ai':
            mappedStage = Stage.AI;
            break;
          case 'preview':
            mappedStage = Stage.PREVIEW;
            break;
          case 'outbound':
            mappedStage = Stage.OUTBOUND;
            break;
          case 'complete':
            mappedStage = Stage.COMPLETE;
            break;
        }

        // Toast on stage transition
        if (mappedStage !== stage && mappedStage !== Stage.COMPLETE) {
          const stageLabel = getStageConfig(mappedStage).label;
          toast.info(`Stage: ${stageLabel} in progress...`, { id: 'pipeline-stage' });
        }

        // Report scraped count if we moved past SCRAPING phase
        if (mappedStage !== Stage.SCRAPING && pipelineRun.scraped_count > reportedScrapedRef.current) {
          const delta = pipelineRun.scraped_count - reportedScrapedRef.current;
          reportUsage('scrape_count', delta);
          reportedScrapedRef.current = pipelineRun.scraped_count;
        }

        setStage(mappedStage);

        if (pipelineRun.status === 'done' || pipelineRun.status === 'failed') {
          setStage(Stage.COMPLETE);
          setIsRunning(false);
          
          if (pipelineRun.status === 'done') {
            // Report sent count on completion
            if (pipelineRun.sent_count > reportedSentRef.current) {
              const delta = pipelineRun.sent_count - reportedSentRef.current;
              reportUsage('email_sent_count', delta);
              reportedSentRef.current = pipelineRun.sent_count;
            }
            
            toast.success(
              `Pipeline complete — ${pipelineRun.sent_count ?? 0} sent, ${pipelineRun.failed_count ?? 0} failed`,
              { id: 'pipeline-stage' }
            );
          } else {
            toast.error('Pipeline run failed', { id: 'pipeline-stage' });
          }
        }
      }
    } else {
      if (sent > 0 || failed > 0) {
        setStage(Stage.COMPLETE);
        setIsRunning(false);
      } else if (ready > 0) {
        setStage(Stage.OUTBOUND);
      } else if (scored > 0) {
        setStage(Stage.PREVIEW);
      } else if (scraped > 0) {
        setStage(Stage.AI);
      }
    }
  }, [runId, stage, reportUsage]);

  useEffect(() => {
    if (!isRunning || !runId) return;
    pollProgress();
    const interval = setInterval(pollProgress, 5000);
    return () => clearInterval(interval);
  }, [isRunning, runId, pollProgress]);

  // ── Core submit function — accepts a skipScrape flag ────────────────────
  const executePipeline = async (skipScrape: boolean, variables: Record<string, string>) => {
    setShowConfirm(false);
    setIsRunning(true);
    setRunId(null);
    setError(null);
    setStage(skipScrape ? Stage.AI : Stage.SCRAPING);
    setCounts({ scraped: 0, scored: 0, ready: 0, sent: 0, failed: 0 });

    reportedScrapedRef.current = 0;
    reportedSentRef.current = 0;
    reportUsage('pipeline_run_count', 1);

    if (skipScrape) {
      toast.info('Skipping scrape, reprocessing existing leads...');
    } else {
      toast.info('Starting fresh scrape...');
    }

    try {
      const response = await fetch('/pipeline-api/pipeline/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location, businessType, variables, skipScrape }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? 'Failed to start pipeline');
      }

      if (data.runId) {
        setRunId(data.runId);
      }

      toast.success(
        skipScrape
          ? 'Pipeline started — processing existing leads'
          : `Pipeline started — scraping ${location} for ${businessType}`,
        { id: 'pipeline-stage' }
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Pipeline failed';
      setError(message);
      toast.error(message);
      setIsRunning(false);
      setStage(Stage.IDLE);
    }
  };

  // ── Form submit — check for existing leads first ─────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const settings = loadSettings();
    const variables = settings.reduce((acc, curr) => {
      if (
        curr.value &&
        /^[A-Z_][A-Z0-9_]*$/.test(curr.key) &&
        !['__proto__', 'constructor', 'prototype'].includes(curr.key)
      ) {
        Reflect.set(acc, curr.key, curr.value);
      }
      return acc;
    }, Object.create(null) as Record<string, string>);

    // Check if this location + business type already has leads
    const checkRes = await fetch('/pipeline-api/pipeline/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ location, businessType, variables })
    });
    const checkData = await checkRes.json() as { exists: boolean; count: number; error?: string };

    if (checkData.exists) {
      // Show confirmation dialog — let user choose
      setExistingCount(checkData.count);
      setPendingVariables(variables);
      setShowConfirm(true);
      return;
    }

    // No existing leads → go straight to full pipeline
    await executePipeline(false, variables);
  };

  const getProgressValue = () => {
    const stages = [Stage.SCRAPING, Stage.AI, Stage.PREVIEW, Stage.OUTBOUND];
    const currentIndex = stages.indexOf(stage);
    if (currentIndex === -1) return stage === Stage.COMPLETE ? 100 : 0;
    return ((currentIndex + 1) / stages.length) * 100;
  };

  const currentStageConfig = getStageConfig(stage);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
          PIPELINE CONTROL
        </h1>
        <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
          TARGET ACQUISITION · AI PROCESSING · DEPLOYMENT · OUTBOUND
        </p>
      </div>

      {/* ── Duplicate-run confirmation dialog ─────────────────────────────── */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-md rounded-lg border border-amber-500/30 bg-card p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div className="space-y-1">
                <h2 className="font-display text-sm font-bold tracking-widest text-foreground">
                  EXISTING LEADS DETECTED
                </h2>
                <p className="font-mono text-xs text-muted-foreground">
                  Found <span className="font-bold text-amber-400">{existingCount} leads</span> already
                  in the database for <span className="font-bold text-foreground">{businessType}</span> in{' '}
                  <span className="font-bold text-foreground">{location}</span>.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {/* Option A: skip scrape, process existing leads */}
              <button
                onClick={() => executePipeline(true, pendingVariables)}
                className="flex w-full items-center gap-3 rounded-md border border-border/50 bg-muted/30 px-4 py-3 text-left transition-colors hover:border-primary/50 hover:bg-primary/10"
              >
                <FastForward className="h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="font-display text-xs font-bold tracking-wider text-foreground">
                    SKIP SCRAPE — USE EXISTING LEADS
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                    Runs AI → Preview → Outbound on the {existingCount} leads already scraped.
                    Leads that already have a message won&apos;t call OpenRouter again.
                  </p>
                </div>
              </button>

              {/* Option B: full fresh scrape */}
              <button
                onClick={() => executePipeline(false, pendingVariables)}
                className="flex w-full items-center gap-3 rounded-md border border-border/50 bg-muted/30 px-4 py-3 text-left transition-colors hover:border-destructive/50 hover:bg-destructive/10"
              >
                <RefreshCw className="h-4 w-4 shrink-0 text-destructive" />
                <div>
                  <p className="font-display text-xs font-bold tracking-wider text-foreground">
                    FRESH SCRAPE — START FROM SCRATCH
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                    Runs a new Apify scrape. New leads are merged in; existing data is preserved.
                  </p>
                </div>
              </button>

              {/* Cancel */}
              <button
                onClick={() => setShowConfirm(false)}
                className="w-full pt-1 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Configuration Card */}
        <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
          <CardHeader className="border-b border-border/30">
            <CardTitle className="font-display text-sm font-semibold tracking-widest text-muted-foreground">
              TARGET CONFIGURATION
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label
                  htmlFor="location"
                  className="font-display text-xs tracking-widest text-muted-foreground"
                >
                  LOCATION
                </Label>
                <Input
                  id="location"
                  placeholder="e.g. Hyderabad"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                  className="border-border/50 bg-muted/30 font-mono text-sm tracking-wide placeholder:text-muted-foreground/40"
                />
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="businessType"
                  className="font-display text-xs tracking-widest text-muted-foreground"
                >
                  BUSINESS TYPE
                </Label>
                <Input
                  id="businessType"
                  placeholder="e.g. interior designer"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  required
                  className="border-border/50 bg-muted/30 font-mono text-sm tracking-wide placeholder:text-muted-foreground/40"
                />
              </div>
              <Button
                type="submit"
                disabled={isRunning}
                className="w-full font-display text-xs tracking-widest"
                size="lg"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    EXECUTING PIPELINE...
                  </>
                ) : (
                  <>
                    <Radar className="mr-2 h-4 w-4" />
                    EXECUTE PIPELINE
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Progress Card */}
        <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
          <CardHeader className="border-b border-border/30">
            <CardTitle className="font-display text-sm font-semibold tracking-widest text-muted-foreground">
              SYSTEM STATUS
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            {/* Stage Indicator */}
            <div className="flex items-center gap-3">
              <currentStageConfig.icon
                className={cn('h-5 w-5', currentStageConfig.color, isRunning && stage !== Stage.IDLE && stage !== Stage.COMPLETE ? 'animate-pulse' : '')}
              />
              <div>
                <p className={cn('font-display text-sm font-bold tracking-wider', currentStageConfig.color)}>
                  {currentStageConfig.label}
                </p>
                {isRunning && (
                  <p className="text-[10px] tracking-wider text-muted-foreground">
                    {getStageConfig(stage).label} IN PROGRESS...
                  </p>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <Progress
              value={getProgressValue()}
              className="h-1.5 bg-muted/30"
            />

            {/* Error Display */}
            {error && (
              <div className="flex items-center gap-2 rounded-sm border border-destructive/30 bg-destructive/10 px-3 py-2">
                <XCircle className="h-4 w-4 text-destructive" />
                <span className="font-mono text-xs text-destructive">{error}</span>
              </div>
            )}

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'SCRAPED', value: counts.scraped, color: 'text-primary' },
                { label: 'SCORED', value: counts.scored, color: 'text-purple-400' },
                { label: 'READY', value: counts.ready, color: 'text-blue-400' },
                { label: 'SENT / FAIL', value: `${counts.sent}/${counts.failed}`, color: 'text-accent' },
              ].map((metric) => (
                <div key={metric.label} className="space-y-1">
                  <p className="font-display text-[10px] tracking-widest text-muted-foreground/60">
                    {metric.label}
                  </p>
                  <p className={cn('font-mono text-xl font-bold', metric.color)}>
                    {metric.value}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
