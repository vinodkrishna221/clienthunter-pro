export const dynamic = 'force-dynamic';
import { getAdminSupabaseService } from '@/lib/admin-supabase-server';
import { UsersClient } from './users-client';

const PAGE_SIZE = 10;

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const resolvedParams = await searchParams;
  const status = resolvedParams.status || 'all';
  const page = parseInt(resolvedParams.page || '1', 10);
  
  const supabase = getAdminSupabaseService();
  
  let query = supabase
    .from('user_profiles')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });
    
  if (status !== 'all') {
    query = query.eq('status', status);
  }
  
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  query = query.range(from, to);
  
  const { data: users, count } = await query;
  const totalPages = count ? Math.ceil(count / PAGE_SIZE) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
        <p className="text-muted-foreground mt-2">Manage approved users, their status, and BYOK access.</p>
      </div>
      
      <UsersClient 
        users={users || []} 
        currentPage={page} 
        totalPages={totalPages} 
        statusFilter={status}
      />
    </div>
  );
}
