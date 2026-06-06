'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { approveWaitlistSubmission, rejectWaitlistSubmission } from './actions';
import type { WaitlistSubmission } from '@/types/admin';
import { Check, X, MoreHorizontal, FileText } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

interface WaitlistClientProps {
  submissions: WaitlistSubmission[];
  currentPage: number;
  totalPages: number;
  statusFilter: string;
}

export function WaitlistClient({ submissions, currentPage, totalPages, statusFilter }: WaitlistClientProps) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleApprove = async (id: string, email: string) => {
    try {
      setLoadingId(id);
      await approveWaitlistSubmission(id, email);
      toast.success('User approved and invited.');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to approve user');
    } finally {
      setLoadingId(null);
    }
  };

  const handleReject = async (id: string, email: string) => {
    const reason = window.prompt('Optional: Enter rejection reason');
    if (reason === null) return; // cancelled
    
    try {
      setLoadingId(id);
      await rejectWaitlistSubmission(id, email, reason);
      toast.success('User rejected.');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to reject user');
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {['all', 'pending', 'approved', 'rejected'].map((status) => (
            <Button
              key={status}
              variant={statusFilter === status ? 'default' : 'outline'}
              size="sm"
              onClick={() => router.push(`/admin/waitlist?status=${status}&page=1`)}
              className="capitalize"
            >
              {status}
            </Button>
          ))}
        </div>
      </div>

      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Business</TableHead>
              <TableHead>Revenue</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {submissions.map((sub) => (
              <TableRow key={sub.id}>
                <TableCell className="font-medium">
                  <div>{sub.full_name}</div>
                  <div className="text-xs text-muted-foreground">{sub.email}</div>
                </TableCell>
                <TableCell className="capitalize">{sub.business_type.replace('_', ' ')}</TableCell>
                <TableCell>{sub.revenue_range}</TableCell>
                <TableCell>
                  <Badge variant={sub.status === 'pending' ? 'secondary' : sub.status === 'approved' ? 'default' : 'destructive'}>
                    {sub.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(sub.created_at), { addSuffix: true })}
                </TableCell>
                <TableCell className="text-right">
                  {sub.status === 'pending' ? (
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleApprove(sub.id, sub.email)} disabled={loadingId === sub.id}>
                        <Check className="h-4 w-4 mr-1 text-green-500" /> Approve
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleReject(sub.id, sub.email)} disabled={loadingId === sub.id}>
                        <X className="h-4 w-4 mr-1 text-red-500" /> Reject
                      </Button>
                    </div>
                  ) : (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => alert(JSON.stringify(sub, null, 2))}>
                          <FileText className="h-4 w-4 mr-2" /> View Details
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {submissions.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No submissions found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end space-x-2 py-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/admin/waitlist?status=${statusFilter}&page=${currentPage - 1}`)}
            disabled={currentPage <= 1}
          >
            Previous
          </Button>
          <div className="text-sm font-medium">
            Page {currentPage} of {totalPages}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/admin/waitlist?status=${statusFilter}&page=${currentPage + 1}`)}
            disabled={currentPage >= totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
