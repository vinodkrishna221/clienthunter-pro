'use client';

import { useState, useCallback, useEffect } from 'react';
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
} from 'lucide-react';
import { createClientSupabaseClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { loadSettings } from '@/settings/settings-manager';

enum Stage {
  IDLE = 'idle',
  SCRAPING = 'scraping',
  AI = 'ai',
  PREVIEW = 'preview',
  OUTBOUND = 'outbound',
  COMPLETE = 'complete',
}

const stageConfig: Record<Stage, { label: string; icon: React.ElementType; color: string }> = {
  [Stage.IDLE]: { label: 'READY', icon: Radar, color: 'text-muted-foreground' },
  [Stage.SCRAPING]: { label: 'SCRAPING', icon: Globe, color: 'text-primary' },
  [Stage.AI]: { label: 'AI PROCESSING', icon: Bot, color: 'text-purple-400' },
  [Stage.PREVIEW]: { label: 'DEPLOYING', icon: Globe, color: 'text-blue-400' },
  [Stage.OUTBOUND]: { label: 'SENDING', icon: Send, color: 'text-accent' },
  [Stage.COMPLETE]: { label: 'COMPLETE', icon: CheckCircle2, color: 'text-accent' },
};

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

  const pollProgress = useCallback(async () => {
    const supabase = createClientSupabaseClient();

    // Poll lead counts for metrics display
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

    // Poll pipeline_runs for authoritative stage info
    if (runId) {
      const { data: pipelineRun } = await supabase
        .from('pipeline_runs')
        .select('stage, status')
        .eq('apify_run_id', runId)
        .single();

      if (pipelineRun) {
        const stageMap: Record<string, Stage> = {
          scraping: Stage.SCRAPING,
          processing_webhook: Stage.SCRAPING,
          ai: Stage.AI,
          preview: Stage.PREVIEW,
          outbound: Stage.OUTBOUND,
          complete: Stage.COMPLETE,
        };
        const mappedStage = stageMap[pipelineRun.stage] ?? Stage.SCRAPING;
        setStage(mappedStage);

        if (pipelineRun.status === 'done' || pipelineRun.status === 'failed') {
          setStage(Stage.COMPLETE);
          setIsRunning(false);
        }
      }
    } else {
      // Fallback: infer stage from lead counts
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
  }, [runId]);

  useEffect(() => {
    if (!isRunning) return;

    pollProgress();
    const interval = setInterval(pollProgress, 5000);

    return () => clearInterval(interval);
  }, [isRunning, pollProgress]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRunning(true);
    setError(null);
    setStage(Stage.SCRAPING);
    setCounts({ scraped: 0, scored: 0, ready: 0, sent: 0, failed: 0 });

    try {
      const settings = loadSettings();
      const variables = settings.reduce((acc, curr) => {
        if (curr.value) acc[curr.key] = curr.value;
        return acc;
      }, {} as Record<string, string>);

      const response = await fetch('/api/pipeline/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location, businessType, variables }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? 'Failed to start pipeline');
      }

      // Store the run ID for polling pipeline_runs
      if (data.runId) {
        setRunId(data.runId);
      }

      // Polling is handled by the useEffect above — nothing else to do here.
      // The pipeline will progress: Apify scrapes → webhook → AI → preview → outbound
      // Frontend polls every 5s and updates stage from pipeline_runs table.
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pipeline failed');
      setIsRunning(false);
      setStage(Stage.IDLE);
    }
  };

  const getProgressValue = () => {
    const stages = [Stage.SCRAPING, Stage.AI, Stage.PREVIEW, Stage.OUTBOUND];
    const currentIndex = stages.indexOf(stage);
    if (currentIndex === -1) return stage === Stage.COMPLETE ? 100 : 0;
    return ((currentIndex + 1) / stages.length) * 100;
  };

  const currentStageConfig = stageConfig[stage];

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
                    {stageConfig[stage].label} IN PROGRESS...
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
