import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import type { Lead, LeadStatus } from '@/types/lead';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface RecentLeadsProps {
  leads: Pick<
    Lead,
    'id' | 'name' | 'phone' | 'status' | 'score' | 'rating' | 'business_type' | 'category' | 'is_claimed' | 'created_at'
  >[];
}

const statusColors: Record<LeadStatus, string> = {
  new: 'border-blue-500/50 bg-blue-500/10 text-blue-400',
  processing: 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400',
  scored: 'border-purple-500/50 bg-purple-500/10 text-purple-400',
  ready_to_send: 'border-green-500/50 bg-green-500/10 text-green-400',
  sent: 'border-gray-500/50 bg-gray-500/10 text-gray-400',
  failed: 'border-red-500/50 bg-red-500/10 text-red-400',
};

export function RecentLeads({ leads }: RecentLeadsProps) {
  if (leads.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-border/50">
        <p className="font-display text-xs tracking-widest text-muted-foreground">
          NO LEADS YET — RUN A PIPELINE
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border/50 bg-card/50">
      <Table>
        <TableHeader>
          <TableRow className="border-border/50 hover:bg-transparent">
            <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
              NAME
            </TableHead>
            <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
              CATEGORY
            </TableHead>
            <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
              SCORE
            </TableHead>
            <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
              STATUS
            </TableHead>
            <TableHead className="font-display text-[10px] tracking-widest text-muted-foreground">
              CREATED
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead, i) => (
            <TableRow
              key={lead.id}
              className={cn(
                'border-border/30 transition-colors hover:bg-primary/5',
                i % 2 === 0 && 'bg-muted/20',
              )}
            >
              <TableCell>
                <Link
                  href={`/leads/${lead.id}`}
                  className="font-medium hover:text-primary hover:underline"
                >
                  {lead.name}
                </Link>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {lead.category ?? lead.business_type ?? 'N/A'}
              </TableCell>
              <TableCell className="font-mono text-sm">
                {lead.score ?? '—'}
              </TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={cn(
                    'font-mono text-[10px] tracking-wider',
                    statusColors[lead.status],
                  )}
                >
                  {lead.status.replace('_', ' ')}
                </Badge>
              </TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(lead.created_at), { addSuffix: true })}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
