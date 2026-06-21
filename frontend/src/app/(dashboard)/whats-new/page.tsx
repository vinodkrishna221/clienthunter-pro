'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, Calendar, PlusCircle, MinusCircle, HelpCircle, History, ArrowRight, Zap, RefreshCw, Terminal } from 'lucide-react';
import Link from 'next/link';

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
  },
  {
    date: 'June 20, 2026',
    version: 'v1.2.0',
    title: 'Real-time Telemetry & Admin Usage Tracking',
    description: 'Enhanced administration controls with real-time statistics and user usage tracking, combined with frontend telemetry and monitoring integrations.',
    type: 'minor',
    added: [
      'Centralized usage counters on the Admin Dashboard page showing active/suspended profiles.',
      'PostHog analytics integration for tracking custom frontend events and engagement metrics.',
      'Sentry error boundary reporting configurations for dashboard components.',
      'Database migration scripts linking user_usage tracking to Supabase tenant tables.'
    ],
    changed: [
      'Optimized backend query performance by structuring explicit SQL joins for analytics counters.'
    ],
    removed: []
  },
  {
    date: 'June 18, 2026',
    version: 'v1.1.1',
    title: 'Calendly Integration Repair & Demo Booking UI',
    description: 'Resolved rendering bugs on the demo booking pages and prevented Calendly slot query failures.',
    type: 'patch',
    added: [
      'Intelligent datetime boundary query to prevent Calendly 400 Bad Request error on same-day bookings.',
      'Sleek, centered single-column layout optimized for 30-minute booking sessions.'
    ],
    changed: [
      'Adjusted page container overflow rules to remove dual scrollbars on the demo pages.'
    ],
    removed: [
      'Removed double-container wrapper layouts from marketing page views.'
    ]
  }
];

export default function WhatsNewPage() {
  const [filterType, setFilterType] = useState<string>('all');

  const filteredChangelog = changelogData.filter((entry) => {
    if (filterType === 'all') return true;
    return entry.type === filterType;
  });

  return (
    <div className="flex-1 space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground flex items-center gap-2">
            <Sparkles className="h-7 w-7 text-primary animate-pulse" />
            WHAT'S NEW
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            PLATFORM CHANGELOG — TRACKING NEW FEATURES, UPDATES, AND OPTIMISATIONS
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-2 rounded-md border border-border/40 bg-muted/20 p-1">
          {['all', 'major', 'minor', 'patch'].map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`rounded px-2.5 py-1 font-display text-[10px] font-bold tracking-wider uppercase transition-all ${
                filterType === type
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Left Side: Timeline Feed */}
        <div className="lg:col-span-3 space-y-8 relative before:absolute before:left-3.5 before:top-4 before:bottom-4 before:w-[1px] before:bg-border/30">
          {filteredChangelog.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-border/40 rounded-lg bg-muted/10">
              <History className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
              <p className="font-display text-xs text-muted-foreground uppercase tracking-widest">
                No matching changes found.
              </p>
            </div>
          ) : (
            filteredChangelog.map((entry, idx) => (
              <div key={entry.version} className="relative pl-10 group">
                {/* Timeline Dot */}
                <div className="absolute left-1.5 top-1.5 h-4.5 w-4.5 rounded-full border-2 border-background bg-muted flex items-center justify-center transition-all duration-300 group-hover:border-primary group-hover:bg-primary/20">
                  <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground group-hover:bg-primary" />
                </div>

                <div className="space-y-4">
                  {/* Card Entry */}
                  <Card className="border-border/40 bg-muted/5 backdrop-blur-sm transition-all duration-300 group-hover:border-primary/30 group-hover:bg-primary/[0.01]">
                    <CardContent className="p-5 space-y-4">
                      {/* Meta information */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/20 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                            {entry.version}
                          </span>
                          <h2 className="font-display text-sm font-bold tracking-wide text-foreground">
                            {entry.title}
                          </h2>
                        </div>
                        <div className="flex items-center gap-1.5 text-muted-foreground font-mono text-[10px] tracking-wide">
                          <Calendar className="h-3 w-3" />
                          <span>{entry.date}</span>
                          <Badge
                            variant="outline"
                            className={`font-mono text-[9px] uppercase border-border/50 ${
                              entry.type === 'major'
                                ? 'border-primary/40 text-primary bg-primary/5'
                                : entry.type === 'minor'
                                ? 'border-accent/40 text-accent bg-accent/5'
                                : 'border-muted-foreground/30 text-muted-foreground'
                            }`}
                          >
                            {entry.type}
                          </Badge>
                        </div>
                      </div>

                      {/* Brief description */}
                      <p className="font-sans text-xs leading-relaxed text-muted-foreground">
                        {entry.description}
                      </p>

                      {/* Detail points */}
                      <div className="grid gap-4 pt-2">
                        {/* What's Added */}
                        {entry.added.length > 0 && (
                          <div className="space-y-2">
                            <h3 className="font-display text-[10px] font-bold tracking-widest text-emerald-400/90 uppercase flex items-center gap-1">
                              <PlusCircle className="h-3.5 w-3.5 text-emerald-400" />
                              What was added
                            </h3>
                            <ul className="space-y-1.5 pl-4.5 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[1px] before:bg-emerald-500/20">
                              {entry.added.map((point, index) => (
                                <li key={index} className="font-sans text-[11px] text-foreground/85 leading-relaxed list-none relative before:absolute before:left-[-12px] before:top-2 before:h-1 before:w-1 before:rounded-full before:bg-emerald-400">
                                  {point}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* What was Changed */}
                        {entry.changed.length > 0 && (
                          <div className="space-y-2">
                            <h3 className="font-display text-[10px] font-bold tracking-widest text-amber-400/90 uppercase flex items-center gap-1">
                              <RefreshCw className="h-3.5 w-3.5 text-amber-400 animate-spin-slow" />
                              What was modified
                            </h3>
                            <ul className="space-y-1.5 pl-4.5 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[1px] before:bg-amber-500/20">
                              {entry.changed.map((point, index) => (
                                <li key={index} className="font-sans text-[11px] text-foreground/85 leading-relaxed list-none relative before:absolute before:left-[-12px] before:top-2 before:h-1 before:w-1 before:rounded-full before:bg-amber-400">
                                  {point}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* What was Removed */}
                        {entry.removed.length > 0 && (
                          <div className="space-y-2">
                            <h3 className="font-display text-[10px] font-bold tracking-widest text-rose-400/90 uppercase flex items-center gap-1">
                              <MinusCircle className="h-3.5 w-3.5 text-rose-400" />
                              What was removed
                            </h3>
                            <ul className="space-y-1.5 pl-4.5 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[1px] before:bg-rose-500/20">
                              {entry.removed.map((point, index) => (
                                <li key={index} className="font-sans text-[11px] text-foreground/85 leading-relaxed list-none relative before:absolute before:left-[-12px] before:top-2 before:h-1 before:w-1 before:rounded-full before:bg-rose-400">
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
            ))
          )}
        </div>

        {/* Right Side: Sidebar Info & Status */}
        <div className="space-y-4 lg:col-span-1">
          {/* Release channels card */}
          <Card className="border-border/40 bg-muted/5">
            <CardContent className="p-4 space-y-3">
              <h3 className="font-display text-[10px] font-bold tracking-widest text-muted-foreground uppercase flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5" />
                ENVIRONMENT
              </h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-muted-foreground">Version</span>
                  <span className="text-foreground">v1.3.0-stable</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-muted-foreground">Branch</span>
                  <span className="text-primary font-bold">feature/whatsapp-click-to-chat</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-muted-foreground">Build status</span>
                  <span className="text-emerald-400 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    passing
                  </span>
                </div>
              </div>
              <div className="border-t border-border/20 pt-2.5">
                <p className="font-sans text-[10px] text-muted-foreground/60 leading-normal">
                  Changelog runs are dynamically added per feature branch. Push updates to main to deploy.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Quick links card */}
          <Card className="border-border/40 bg-muted/5">
            <CardContent className="p-4 space-y-2.5">
              <h3 className="font-display text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
                QUICK DIRECT LINKS
              </h3>
              <div className="flex flex-col gap-1.5">
                <Link
                  href="/dashboard"
                  className="group flex items-center justify-between text-xs text-muted-foreground hover:text-foreground hover:underline transition-all"
                >
                  <span>Go to Overview Dashboard</span>
                  <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>
                <Link
                  href="/leads"
                  className="group flex items-center justify-between text-xs text-muted-foreground hover:text-foreground hover:underline transition-all"
                >
                  <span>Verify Leads Outreach</span>
                  <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>
                <Link
                  href="/settings"
                  className="group flex items-center justify-between text-xs text-muted-foreground hover:text-foreground hover:underline transition-all"
                >
                  <span>Update WHATSAPP_MODE</span>
                  <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
