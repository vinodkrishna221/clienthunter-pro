import { createServerSupabaseClient } from '@/lib/supabase/server';
import { LeadsTable } from '@/components/leads/leads-table';
import type { Lead, LeadStatus } from '@/types/lead';

interface LeadsPageProps {
  searchParams: Promise<{
    status?: string;
    sort?: string;
    order?: 'asc' | 'desc';
  }>;
}

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  const params = await searchParams;
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from('leads')
    .select('id, name, phone, website, status, score, rating, business_type, preview_url, sent_date, created_at, email');

  if (params.status) {
    query = query.eq('status', params.status);
  }

  const sortBy = params.sort || 'created_at';
  const ascending = params.order !== 'desc';
  query = query.order(sortBy, { ascending });

  const { data: leads, error } = await query;

  if (error) {
    console.error('[Leads] Fetch error:', error);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
          TARGET DATABASE
        </h1>
        <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
          {leads?.length ?? 0} RECORDS FOUND
          {params.status && ` · FILTERED BY: ${params.status.toUpperCase()}`}
        </p>
      </div>

      <LeadsTable
        leads={(leads ?? []) as Lead[]}
        currentStatus={params.status as LeadStatus | undefined}
        currentSort={params.sort}
        currentOrder={params.order}
      />
    </div>
  );
}
