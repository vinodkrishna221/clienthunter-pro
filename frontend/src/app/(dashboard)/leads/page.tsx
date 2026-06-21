'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClientSupabaseClient } from '@/lib/supabase/client';
import { LeadsTable } from '@/components/leads/leads-table';
import type { Lead } from '@/types/lead';

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  const status = searchParams.get('status') || undefined;
  const sort = searchParams.get('sort') || 'created_at';
  const order = (searchParams.get('order') as 'asc' | 'desc') || 'desc';

  useEffect(() => {
    async function fetchLeads() {
      try {
        const supabase = createClientSupabaseClient();

        let query = supabase
          .from('leads')
          .select('id, name, phone, website, status, score, rating, business_type, category, is_claimed, preview_url, sent_date, created_at, email, message');

        if (status) {
          query = query.eq('status', status);
        }

        const ascending = order !== 'desc';
        query = query.order(sort, { ascending });

        const { data, error: fetchError } = await query;

        if (fetchError) throw fetchError;

        setLeads((data ?? []) as Lead[]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load leads');
      } finally {
        setLoading(false);
      }
    }

    fetchLeads();
  }, [status, sort, order]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 pb-10">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            TARGET DATABASE
          </h1>
        </div>
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 pb-10">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            TARGET DATABASE
          </h1>
        </div>
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <p className="font-mono text-sm text-destructive">Error: {error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-2 font-display text-xs tracking-wider text-primary hover:underline"
          >
            RETRY
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
          TARGET DATABASE
        </h1>
        <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
          {leads.length} RECORDS FOUND
          {status && ` · FILTERED BY: ${status.toUpperCase()}`}
        </p>
      </div>

      <LeadsTable
        leads={leads}
        currentStatus={status as Lead['status'] | undefined}
        currentSort={sort}
        currentOrder={order}
      />
    </div>
  );
}
