import { getAdminSupabaseService } from '@/lib/admin-supabase-server';
import { notFound } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, User as UserIcon } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default async function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const userId = resolvedParams.id;
  const supabase = getAdminSupabaseService();

  const [{ data: profile }, { data: usage }, { data: adminActions }, { data: waitlistSub }] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('user_id', userId).single(),
    supabase.from('user_usage').select('*').eq('user_id', userId).single(),
    supabase.from('admin_actions_log').select('*').eq('target_user_id', userId).order('created_at', { ascending: false }),
    supabase.from('waitlist_submissions').select('*').eq('email', (await supabase.from('user_profiles').select('email').eq('user_id', userId).single()).data?.email).single()
  ]);

  if (!profile) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/admin/users">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{profile.full_name}</h1>
          <p className="text-muted-foreground mt-1">{profile.email}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Badge variant={profile.status === 'active' ? 'default' : 'destructive'} className="text-sm">
            {profile.status}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profile Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-muted-foreground">User ID</div>
                <div className="font-mono text-xs mt-1 truncate" title={profile.user_id}>{profile.user_id}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Joined</div>
                <div>{formatDistanceToNow(new Date(profile.created_at), { addSuffix: true })}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Business Type</div>
                <div className="capitalize">{profile.business_type.replace('_', ' ')}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Revenue</div>
                <div>{profile.revenue_range}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Location</div>
                <div>{profile.location || 'N/A'}</div>
              </div>
              <div>
                <div className="text-muted-foreground">BYOK Status</div>
                <div>
                  <Badge variant={profile.byok_configured ? 'outline' : 'secondary'}>
                    {profile.byok_configured ? 'Configured' : 'Not Configured'}
                  </Badge>
                </div>
              </div>
            </div>
            
            {profile.status === 'suspended' && (
              <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                <div className="font-semibold text-destructive text-sm mb-1">Suspension Reason:</div>
                <div className="text-sm text-destructive">{profile.suspended_reason || 'No reason provided'}</div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Usage Metrics</CardTitle>
          </CardHeader>
          <CardContent>
            {usage ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-center">
                <div className="p-4 border rounded-md">
                  <div className="text-2xl font-bold">{usage.scrape_count}</div>
                  <div className="text-xs text-muted-foreground mt-1">Scrapes</div>
                </div>
                <div className="p-4 border rounded-md">
                  <div className="text-2xl font-bold">{usage.pipeline_run_count}</div>
                  <div className="text-xs text-muted-foreground mt-1">Pipelines</div>
                </div>
                <div className="p-4 border rounded-md">
                  <div className="text-2xl font-bold">{usage.call_count}</div>
                  <div className="text-xs text-muted-foreground mt-1">Calls</div>
                </div>
                <div className="p-4 border rounded-md">
                  <div className="text-2xl font-bold">{usage.email_sent_count}</div>
                  <div className="text-xs text-muted-foreground mt-1">Emails</div>
                </div>
                <div className="p-4 border rounded-md">
                  <div className="text-2xl font-bold">{usage.whatsapp_sent_count}</div>
                  <div className="text-xs text-muted-foreground mt-1">WhatsApp</div>
                </div>
                <div className="p-4 border rounded-md bg-muted/50">
                  <div className="text-xs font-semibold text-muted-foreground mb-1">Last Active</div>
                  <div className="text-sm">
                    {usage.last_active_at ? formatDistanceToNow(new Date(usage.last_active_at), { addSuffix: true }) : 'Never'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">No usage data found.</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Waitlist Application</CardTitle>
          </CardHeader>
          <CardContent>
            {waitlistSub ? (
              <div className="space-y-4 text-sm">
                <div>
                  <span className="text-muted-foreground block mb-1">Acquisition Methods:</span>
                  <div className="flex flex-wrap gap-1">
                    {waitlistSub.client_acquisition_methods?.map((m: string) => (
                      <Badge key={m} variant="secondary" className="text-xs font-normal capitalize">
                        {m.replace('_', ' ')}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground block mb-1">Referral Source:</span>
                  <span className="capitalize">{waitlistSub.referral_source.replace('_', ' ')}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block mb-1">Biggest Pain Point:</span>
                  <div className="p-3 bg-muted rounded-md italic">
                    "{waitlistSub.biggest_pain_point}"
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">No original waitlist submission found.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Admin Actions Log</CardTitle>
            <CardDescription>History of admin actions taken on this user</CardDescription>
          </CardHeader>
          <CardContent>
            {adminActions && adminActions.length > 0 ? (
              <div className="space-y-4">
                {adminActions.map(action => (
                  <div key={action.id} className="flex items-start justify-between border-b pb-3 last:border-0">
                    <div>
                      <div className="font-medium text-sm capitalize">{action.action.replace('_', ' ')}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Admin: {action.admin_id.substring(0, 8)}...
                      </div>
                      {action.metadata?.reason && (
                        <div className="text-xs mt-1 italic">Reason: {action.metadata.reason}</div>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground text-right whitespace-nowrap ml-4">
                      {formatDistanceToNow(new Date(action.created_at), { addSuffix: true })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">No admin actions recorded.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
