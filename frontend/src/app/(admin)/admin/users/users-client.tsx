'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { suspendUser, reactivateUser, deleteUser } from './actions';
import type { UserProfile } from '@/types/admin';
import { MoreHorizontal, ShieldAlert, ShieldCheck, Trash2, UserSearch } from 'lucide-react';
import { toast } from 'sonner';

interface UsersClientProps {
  users: UserProfile[];
  currentPage: number;
  totalPages: number;
  statusFilter: string;
}

export function UsersClient({ users, currentPage, totalPages, statusFilter }: UsersClientProps) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleSuspend = async (id: string, email: string) => {
    const reason = window.prompt('Enter reason for suspension:');
    if (reason === null) return;
    
    try {
      setLoadingId(id);
      await suspendUser(id, email, reason);
      toast.success('User suspended successfully.');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to suspend user');
    } finally {
      setLoadingId(null);
    }
  };

  const handleReactivate = async (id: string) => {
    try {
      setLoadingId(id);
      await reactivateUser(id);
      toast.success('User reactivated successfully.');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to reactivate user');
    } finally {
      setLoadingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;
    
    try {
      setLoadingId(id);
      await deleteUser(id);
      toast.success('User deleted successfully.');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete user');
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {['all', 'active', 'suspended'].map((status) => (
            <Button
              key={status}
              variant={statusFilter === status ? 'default' : 'outline'}
              size="sm"
              onClick={() => router.push(`/admin/users?status=${status}&page=1`)}
              className="capitalize"
            >
              {status}
            </Button>
          ))}
        </div>
      </div>

      <div className="border rounded-md bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Business</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>BYOK</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">
                  <div>{user.full_name}</div>
                  <div className="text-xs text-muted-foreground">{user.email}</div>
                </TableCell>
                <TableCell className="capitalize">{user.business_type.replace('_', ' ')}</TableCell>
                <TableCell>
                  <Badge variant={user.status === 'active' ? 'default' : 'destructive'}>
                    {user.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={user.byok_configured ? 'outline' : 'secondary'}>
                    {user.byok_configured ? 'Yes' : 'No'}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(user.created_at), { addSuffix: true })}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0" disabled={loadingId === user.user_id}>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => router.push(`/admin/users/${user.user_id}`)}>
                        <UserSearch className="h-4 w-4 mr-2" /> View Details
                      </DropdownMenuItem>
                      {user.status === 'active' ? (
                        <DropdownMenuItem onClick={() => handleSuspend(user.user_id, user.email)}>
                          <ShieldAlert className="h-4 w-4 mr-2 text-orange-500" /> Suspend User
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => handleReactivate(user.user_id)}>
                          <ShieldCheck className="h-4 w-4 mr-2 text-green-500" /> Reactivate User
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => handleDelete(user.user_id)} className="text-destructive focus:bg-destructive focus:text-destructive-foreground">
                        <Trash2 className="h-4 w-4 mr-2" /> Delete User
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {users.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No users found.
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
            onClick={() => router.push(`/admin/users?status=${statusFilter}&page=${currentPage - 1}`)}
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
            onClick={() => router.push(`/admin/users?status=${statusFilter}&page=${currentPage + 1}`)}
            disabled={currentPage >= totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
