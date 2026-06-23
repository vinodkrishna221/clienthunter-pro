'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, Calendar, PlusCircle, MinusCircle, RefreshCw } from 'lucide-react';

interface ChangelogEntry {
  date: string;
  version: string;
  title: string;
  description: string;
  type: 'major' | 'minor' | 'patch';
  added: string[];
  changed: string[];
  removed: string[];
}

const changelogData: ChangelogEntry[] = [
  {
    date: 'June 23, 2026',
    version: 'v1.4.1',
    title: 'Resilient OpenRouter Key Pool & Connection Reuse',
    description: 'Upgraded backend message generation to support multiple API key rotation, automatic cooldown / failover recovery, and persistent connection pooling.',
    type: 'patch',
    added: [
      'Multi-API key rotation support inside OPENROUTER_API_KEY settings field.',
      'Active health monitoring / cooldown mechanism (circuit breaker) for rate-limited (429) or quota limit (402) keys.',
      'Fail-fast security check that immediately retires invalid / revoked (401/403) keys from the active pool.',
      'Persistent HTTP connection reuse (TCP pooling) using shared aiohttp.ClientSession in pipeline_ai stage.',
      'Dynamic retry scaling where total retries scale automatically to match the size of the API key pool.',
      'Validation checks on key pool initialization to catch empty or missing keys early.',
      'Resilient parse error handling preventing JSONDecodeError from penalizing API key health.'
    ],
    changed: [],
    removed: []
  },
  {
    date: 'June 23, 2026',
    version: 'v1.4.0',
    title: 'Dynamic Outreach System Prompt Editor',
    description: 'Added a custom prompt manager allowing users to modify, preview, and save the AI system prompt used to draft outbound lead messages.',
    type: 'minor',
    added: [
      'Custom outreach system prompt editor page in dashboard.',
      'Supabase database schema configuration (outreach_settings table).',
      'Dynamic system prompt resolution in Python pipeline_ai processor.'
    ],
    changed: [],
    removed: []
  },
  {
    date: 'June 21, 2026',
    version: 'v1.3.0',
    title: 'WhatsApp Click-to-Chat & Outreach Queue',
    description: 'Introduced a cost-free, zero-setup manual WhatsApp Click-to-Chat flow with sequential queue automation to streamline outreach directly from the dashboard.',
    type: 'major',
    added: [
      'Free manual WhatsApp Click-to-Chat (wa.me) links integration in leads list and details page.',
      'WhatsApp Outreach Queue bar with a sequential "Send & Next" workflow (avoids browser popup blockers).',
      'WHATSAPP_MODE environment variable config in dashboard settings supporting click_to_chat and api values.',
      'Auto-formatting and E.164 normalization for phone digits to prevent invalid WhatsApp chat link failures.',
      'Skipping mechanism in the background voice/outbound agent to prevent automated sends from failing when Click-to-Chat is selected.'
    ],
    changed: [
      'Updated leads table layout to include a dedicated WhatsApp MSG action column.',
      'Preserved existing Meta Cloud API codebase, moving it behind the new WHATSAPP_MODE feature flag.'
    ],
    removed: [
      'Removed strict validation checks for WHATSAPP_TOKEN and WHATSAPP_PHONE_ID setting fields (now marked as optional).'
    ]
  }
];

export default function WhatsNewPage() {
  return (
    <div className="flex-1 space-y-6 pb-10 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-border/20 pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground flex items-center gap-2">
            <Sparkles className="h-7 w-7 text-primary animate-pulse" />
            WHAT&apos;S NEW
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            PLATFORM CHANGELOG — TRACKING NEW FEATURES, UPDATES, AND OPTIMISATIONS
          </p>
        </div>
      </div>

      <div className="relative before:absolute before:left-3.5 before:top-4 before:bottom-4 before:w-[1px] before:bg-border/30">
        {changelogData.map((entry) => (
          <div key={entry.title} className="relative pl-10 group">
            {/* Timeline Dot */}
            <div className="absolute left-1.5 top-1.5 h-4.5 w-4.5 rounded-full border-2 border-background bg-muted flex items-center justify-center transition-all duration-300 group-hover:border-primary group-hover:bg-primary/20">
              <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground group-hover:bg-primary" />
            </div>

            <div className="space-y-4">
              {/* Card Entry */}
              <Card className="border-border/40 bg-muted/5 backdrop-blur-sm transition-all duration-300 group-hover:border-primary/30 group-hover:bg-primary/[0.01]">
                <CardContent className="p-6 md:p-8 space-y-6">
                  {/* Meta information */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/20 pb-4">
                    <h2 className="font-display text-base md:text-lg font-bold tracking-wide text-foreground">
                      {entry.title}
                    </h2>
                    <div className="flex items-center gap-2 text-zinc-400 font-mono text-xs tracking-wide">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{entry.date}</span>
                      <Badge
                        variant="outline"
                        className="font-mono text-[10px] uppercase border-primary/40 text-primary bg-primary/5"
                      >
                        {entry.type}
                      </Badge>
                    </div>
                  </div>

                  {/* Brief description */}
                  <p 
                    className="text-sm md:text-base leading-relaxed text-zinc-300 font-normal"
                    style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                  >
                    {entry.description}
                  </p>

                  {/* Detail points */}
                  <div className="grid gap-6 pt-2">
                    {/* What's Added */}
                    {entry.added.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-display text-xs font-bold tracking-widest text-emerald-400/90 uppercase flex items-center gap-1.5">
                          <PlusCircle className="h-4 w-4 text-emerald-400" />
                          What was added
                        </h3>
                        <ul className="space-y-2.5 pl-5 relative before:absolute before:left-2 before:top-2.5 before:bottom-2.5 before:w-[1px] before:bg-emerald-500/20">
                          {entry.added.map((point, index) => (
                            <li 
                              key={index} 
                              className="text-xs md:text-sm text-zinc-200 leading-relaxed list-none relative before:absolute before:left-[-14px] before:top-2 before:h-1.5 before:w-1.5 before:rounded-full before:bg-emerald-400 font-normal"
                              style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                            >
                              {point}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* What was Modified */}
                    {entry.changed.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-display text-xs font-bold tracking-widest text-amber-400/90 uppercase flex items-center gap-1.5">
                          <RefreshCw className="h-4 w-4 text-amber-400" />
                          What was modified
                        </h3>
                        <ul className="space-y-2.5 pl-5 relative before:absolute before:left-2 before:top-2.5 before:bottom-2.5 before:w-[1px] before:bg-amber-500/20">
                          {entry.changed.map((point, index) => (
                            <li 
                              key={index} 
                              className="text-xs md:text-sm text-zinc-200 leading-relaxed list-none relative before:absolute before:left-[-14px] before:top-2 before:h-1.5 before:w-1.5 before:rounded-full before:bg-amber-400 font-normal"
                              style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                            >
                              {point}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* What was Removed */}
                    {entry.removed.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-display text-xs font-bold tracking-widest text-rose-400/90 uppercase flex items-center gap-1.5">
                          <MinusCircle className="h-4 w-4 text-rose-400" />
                          What was removed
                        </h3>
                        <ul className="space-y-2.5 pl-5 relative before:absolute before:left-2 before:top-2.5 before:bottom-2.5 before:w-[1px] before:bg-rose-500/20">
                          {entry.removed.map((point, index) => (
                            <li 
                              key={index} 
                              className="text-xs md:text-sm text-zinc-200 leading-relaxed list-none relative before:absolute before:left-[-14px] before:top-2 before:h-1.5 before:w-1.5 before:rounded-full before:bg-rose-400 font-normal"
                              style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                            >
                              {point}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
