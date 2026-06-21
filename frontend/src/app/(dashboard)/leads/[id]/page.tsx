'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { createClientSupabaseClient } from '@/lib/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ArrowLeft, ExternalLink, RefreshCw, MessageCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import type { Lead, LeadStatus } from '@/types/lead';
import { sendViaWhatsApp } from '@/lib/whatsapp-chat';
import { useUsageReporter } from '@/hooks/useUsageReporter';
import { toast } from 'sonner';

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

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [whatsappSending, setWhatsappSending] = useState(false);
  const { reportUsage } = useUsageReporter();

  const handleWhatsApp = async () => {
    if (!lead?.phone) {
      toast.error('No phone number available for this lead.');
      return;
    }
    setWhatsappSending(true);
    try {
      const success = await sendViaWhatsApp(
        lead.id,
        lead.phone,
        lead.message,
        lead.preview_url,
      );
      if (success) {
        reportUsage('whatsapp_sent_count', 1);
        toast.success(`WhatsApp opened for ${lead.name ?? lead.phone}`);
        // Update local state to reflect sent status
        setLead((prev) => prev ? { ...prev, status: 'sent' as LeadStatus, sent_date: new Date().toISOString() } : prev);
      } else {
        toast.error('Popup blocked — please allow popups for this site.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WhatsApp send failed';
      toast.error(msg);
    } finally {
      setWhatsappSending(false);
    }
  };

  useEffect(() => {
    async function fetchLead() {
      if (!params.id) return;

      try {
        const supabase = createClientSupabaseClient();

        const { data, error: fetchError } = await supabase
          .from('leads')
          .select('*')
          .eq('id', params.id)
          .single();

        if (fetchError) throw fetchError;
        if (!data) throw new Error('Lead not found');

        setLead(data as Lead);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load lead');
      } finally {
        setLoading(false);
      }
    }

    fetchLead();
  }, [params.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/leads">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-lg bg-muted" />
          <div className="h-64 animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/leads">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="font-display text-2xl font-bold tracking-wider text-destructive">
            ERROR
          </h1>
        </div>
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <p className="font-mono text-sm text-destructive">{error || 'Lead not found'}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
            className="mt-2"
          >
            <RefreshCw className="mr-2 h-3.5 w-3.5" />
            RETRY
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild className="hover:bg-primary/10">
          <Link href="/leads">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="font-display text-2xl font-bold tracking-wider text-foreground">
            {lead.name}
          </h1>
          <p className="font-mono text-xs tracking-wide text-muted-foreground">
            ID: {lead.id.slice(0, 8)}... · {lead.business_type ?? 'UNKNOWN TYPE'}
          </p>
        </div>
        <Badge
          variant="outline"
          className={getStatusColor(lead.status)}
        >
          {lead.status.replace('_', ' ')}
        </Badge>
        <Button
          size="sm"
          variant="outline"
          disabled={whatsappSending || !lead.phone}
          onClick={() => void handleWhatsApp()}
          className="h-8 gap-1.5 border-green-500/40 font-display text-[10px] tracking-wider text-green-400 hover:border-green-500 hover:bg-green-500/10"
          title={lead.phone ? `Send via WhatsApp to ${lead.phone}` : 'No phone number available'}
        >
          {whatsappSending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <MessageCircle className="h-3.5 w-3.5" />
          )}
          {whatsappSending ? 'OPENING…' : 'WHATSAPP'}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Lead Information Card */}
        <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
          <CardHeader className="border-b border-border/30">
            <CardTitle className="font-display text-xs font-semibold tracking-widest text-muted-foreground">
              TARGET DATA
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            {[
              { label: 'ADDRESS', value: lead.address },
              { label: 'PHONE', value: lead.phone },
              {
                label: 'EMAIL',
                value: lead.email,
                isLink: !!lead.email,
                href: lead.email ? `mailto:${lead.email}` : undefined,
              },
              {
                label: 'WEBSITE',
                value: lead.website,
                isLink: !!lead.website,
                href: lead.website ?? undefined,
              },
              { label: 'BUSINESS TYPE', value: lead.business_type },
              {
                label: 'RATING',
                value: `${lead.rating} / 5`,
              },
              { label: 'REVIEWS', value: lead.reviews_count },
              {
                label: 'STATUS',
                value: lead.permanently_closed ? 'PERMANENTLY CLOSED' : 'ACTIVE',
                isDanger: lead.permanently_closed,
              },
            ].map(({ label, value, isLink, href, isDanger }) => (
              <div key={label} className="flex items-start justify-between gap-4">
                <span className="font-display text-[10px] tracking-widest text-muted-foreground/60">
                  {label}
                </span>
                {isLink && href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="max-w-[280px] text-right font-mono text-sm text-primary hover:underline inline-flex items-center gap-1"
                  >
                    {value}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span
                    className={`max-w-[280px] text-right font-mono text-sm ${
                      isDanger ? 'text-destructive' : 'text-foreground'
                    }`}
                  >
                    {value ?? '—'}
                  </span>
                )}
              </div>
            ))}

            {/* ── Enrichment fields ───────────────────────────────────── */}
            {lead.category && (
              <div className="flex items-start justify-between gap-4">
                <span className="font-display text-[10px] tracking-widest text-muted-foreground/60">CATEGORY</span>
                <span className="max-w-[280px] text-right font-mono text-sm text-foreground">{lead.category}</span>
              </div>
            )}
            {lead.price_level && (
              <div className="flex items-start justify-between gap-4">
                <span className="font-display text-[10px] tracking-widest text-muted-foreground/60">PRICE LEVEL</span>
                <span className="max-w-[280px] text-right font-mono text-sm text-foreground">{lead.price_level}</span>
              </div>
            )}
            {lead.is_claimed !== null && (
              <div className="flex items-start justify-between gap-4">
                <span className="font-display text-[10px] tracking-widest text-muted-foreground/60">LISTING</span>
                <span className={`font-mono text-sm ${lead.is_claimed ? 'text-muted-foreground' : 'text-yellow-400'}`}>
                  {lead.is_claimed ? 'CLAIMED' : '⚠ UNCLAIMED'}
                </span>
              </div>
            )}
            {Array.isArray(lead.emails) && lead.emails.length > 1 && (
              <div className="flex items-start justify-between gap-4">
                <span className="font-display text-[10px] tracking-widest text-muted-foreground/60">ALL EMAILS</span>
                <div className="flex flex-col items-end gap-1">
                  {lead.emails.map((e) => (
                    <a key={e} href={`mailto:${e}`} className="font-mono text-xs text-primary hover:underline">{e}</a>
                  ))}
                </div>
              </div>
            )}
            {(lead.instagram_url || lead.facebook_url || lead.linkedin_url) && (
              <div className="flex items-start justify-between gap-4">
                <span className="font-display text-[10px] tracking-widest text-muted-foreground/60">SOCIAL</span>
                <div className="flex flex-col items-end gap-1">
                  {lead.instagram_url && (
                    <a href={lead.instagram_url} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-primary hover:underline inline-flex items-center gap-1">
                      Instagram <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {lead.facebook_url && (
                    <a href={lead.facebook_url} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-primary hover:underline inline-flex items-center gap-1">
                      Facebook <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {lead.linkedin_url && (
                    <a href={lead.linkedin_url} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-primary hover:underline inline-flex items-center gap-1">
                      LinkedIn <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Analysis Card */}
        <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
          <CardHeader className="border-b border-border/30">
            <CardTitle className="font-display text-xs font-semibold tracking-widest text-muted-foreground">
              AI ANALYSIS
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            {/* Score */}
            <div>
              <p className="font-display text-[10px] tracking-widest text-muted-foreground/60 mb-2">
                QUALITY SCORE
              </p>
              <div className="flex items-end gap-2">
                <span className="font-mono text-5xl font-bold text-primary">
                  {lead.score ?? '—'}
                </span>
                {lead.score !== null && (
                  <span className="font-mono text-sm text-muted-foreground mb-2">
                    / 100
                  </span>
                )}
              </div>
              {lead.score !== null && (
                <div className="mt-2 h-1 rounded-full bg-muted/30 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-1000"
                    style={{ width: `${lead.score}%` }}
                  />
                </div>
              )}
            </div>

            {/* Generated Message */}
            <div>
              <p className="font-display text-[10px] tracking-widest text-muted-foreground/60 mb-2">
                GENERATED MESSAGE
              </p>
              <div className="rounded-sm border border-border/30 bg-muted/20 p-4">
                <p className="whitespace-pre-wrap font-mono text-sm leading-relaxed text-foreground/90">
                  {lead.message ?? 'NO MESSAGE GENERATED'}
                </p>
              </div>
            </div>

            {/* Preview URL */}
            {lead.preview_url && (
              <div>
                <p className="font-display text-[10px] tracking-widest text-muted-foreground/60 mb-2">
                  PREVIEW URL
                </p>
                <a
                  href={lead.preview_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-mono text-sm text-primary hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  VIEW LIVE PREVIEW
                </a>
              </div>
            )}

            {/* Sent Date */}
            {lead.sent_date && (
              <div>
                <p className="font-display text-[10px] tracking-widest text-muted-foreground/60 mb-2">
                  DELIVERED
                </p>
                <p className="font-mono text-sm text-accent">
                  {new Date(lead.sent_date).toLocaleString('en-US', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Maps URL */}
      {lead.maps_url && (
        <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
          <CardHeader className="border-b border-border/30">
            <CardTitle className="font-display text-xs font-semibold tracking-widest text-muted-foreground">
              LOCATION INTEL
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <a
              href={lead.maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-mono text-sm text-primary hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              VIEW ON GOOGLE MAPS
            </a>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
