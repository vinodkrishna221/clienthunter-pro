import { createServerSupabaseClient } from '@/lib/supabase/server';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { LeadStatus } from '@/types/lead';

interface LeadDetailPageProps {
  params: Promise<{ id: string }>;
}

const statusColors: Record<LeadStatus, string> = {
  new: 'border-blue-500/50 bg-blue-500/10 text-blue-400',
  processing: 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400',
  scored: 'border-purple-500/50 bg-purple-500/10 text-purple-400',
  ready_to_send: 'border-green-500/50 bg-green-500/10 text-green-400',
  sent: 'border-gray-500/50 bg-gray-500/10 text-gray-400',
  failed: 'border-red-500/50 bg-red-500/10 text-red-400',
};

export default async function LeadDetailPage({ params }: LeadDetailPageProps) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const { data: lead, error } = await supabase
    .from('leads')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !lead) {
    notFound();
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
          className={statusColors[lead.status as LeadStatus]}
        >
          {lead.status.replace('_', ' ')}
        </Badge>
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
