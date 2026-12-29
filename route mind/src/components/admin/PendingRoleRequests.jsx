import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UserCheck, UserX, Clock, ShieldAlert } from 'lucide-react';
import Card, { CardHeader } from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { useToast } from '../../context/ToastContext';
import { isMockMode } from '../../constants/app';
import { getCollection, updateDocument, setDocument, queryCollection, where } from '../../firebase/firestore';

export default function PendingRoleRequests() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [mockRequests, setMockRequests] = useState([
    {
      id: 'usr_req_001',
      name: 'Rohan Sharma',
      email: 'rohan.sharma@example.com',
      requestedRole: 'driver',
      createdAt: new Date().toISOString(),
    },
  ]);

  const { data: requests = [], isLoading, refetch } = useQuery({
    queryKey: ['admin', 'pending-role-requests'],
    queryFn: async () => {
      if (isMockMode) {
        return mockRequests;
      }
      try {
        const users = await queryCollection('users', [where('isDeleted', '==', false)]);
        return users.filter((u) => u.requestedRole && u.requestedRole !== u.role);
      } catch (err) {
        console.warn('Could not fetch pending role requests:', err);
        return [];
      }
    },
  });

  const approveMutation = useMutation({
    mutationFn: async ({ user, newRole }) => {
      if (isMockMode) {
        setMockRequests((prev) => prev.filter((r) => r.id !== user.id));
        return;
      }
      // Update role on users doc
      await updateDocument('users', user.id, {
        role: newRole,
        requestedRole: null,
      });

      // Ensure profile doc exists in corresponding role collection
      const targetCollection = newRole === 'driver' ? 'drivers' : 'salesmen';
      await setDocument(targetCollection, user.id, {
        uid: user.id,
        name: user.name || user.email?.split('@')[0],
        email: user.email,
        role: newRole,
        status: 'available',
      });
    },
    onSuccess: (_, { user, newRole }) => {
      toast.success(`Approved ${user.name || user.email} as ${newRole}!`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'pending-role-requests'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'salesmen'] });
      refetch();
    },
    onError: (err) => {
      toast.error(`Approval failed: ${err.message}`);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ user }) => {
      if (isMockMode) {
        setMockRequests((prev) => prev.filter((r) => r.id !== user.id));
        return;
      }
      await updateDocument('users', user.id, {
        requestedRole: null,
      });
    },
    onSuccess: (_, { user }) => {
      toast.info(`Rejected role request for ${user.name || user.email}`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'pending-role-requests'] });
      refetch();
    },
    onError: (err) => {
      toast.error(`Action failed: ${err.message}`);
    },
  });

  if (requests.length === 0) return null;

  return (
    <Card className="border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900/30 dark:bg-amber-950/10">
      <CardHeader
        title={
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
            <Clock size={18} className="text-amber-600 dark:text-amber-400" />
            <span className="font-semibold">Pending Role Requests ({requests.length})</span>
          </div>
        }
        subtitle="New signups requesting Driver or Salesman permissions"
      />
      <div className="mt-3 divide-y divide-amber-200/60 dark:divide-amber-900/30">
        {requests.map((req) => (
          <div key={req.id} className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-900 dark:text-white">{req.name || 'Unnamed User'}</span>
                <Badge color="warning" size="sm">
                  Requested: {req.requestedRole}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{req.email}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="primary"
                icon={UserCheck}
                loading={approveMutation.isPending}
                onClick={() => approveMutation.mutate({ user: req, newRole: req.requestedRole })}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={UserX}
                loading={rejectMutation.isPending}
                onClick={() => rejectMutation.mutate({ user: req })}
              >
                Reject
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

