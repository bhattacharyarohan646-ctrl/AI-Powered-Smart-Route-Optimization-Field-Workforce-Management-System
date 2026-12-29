import React, { useEffect, useState } from 'react';
import { useAuth } from '../../AuthContext';
import { getCollection, setDocument } from '../../firebase/firestore';
import Button from '../../components/ui/Button';
import { USER_ROLES } from '../../constants/roles';

/**
 * Admin view for approving pending role requests.
 * Shows users whose `requestedRole` is set (driver or salesman).
 * Admin can approve, which updates the user's `role` and clears `requestedRole`.
 */
export default function PendingRoleRequests() {
  const { role: currentRole } = useAuth(); // current user's role
  const isAdmin = currentRole === USER_ROLES.ADMIN;
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadPending = async () => {
    setLoading(true);
    try {
      const users = await getCollection('users');
      const filtered = users.filter(
        (u) => u.requestedRole && u.role === USER_ROLES.CUSTOMER
      );
      setPending(filtered);
    } catch (err) {
      console.error('Failed to load pending role requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) loadPending();
  }, [isAdmin]);

  const approve = async (user) => {
    try {
      await setDocument('users', user.uid, {
        role: user.requestedRole,
        requestedRole: null,
      });
      // Refresh list
      loadPending();
    } catch (err) {
      console.error('Failed to approve role request for', user.uid, err);
    }
  };

  if (!isAdmin) return null;

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Pending Role Requests</h2>
      {loading ? (
        <p>Loading...</p>
      ) : pending.length === 0 ? (
        <p>No pending role requests.</p>
      ) : (
        <table className="min-w-full border">
          <thead>
            <tr className="bg-gray-100">
              <th className="p-2 border">Name</th>
              <th className="p-2 border">Email</th>
              <th className="p-2 border">Requested Role</th>
              <th className="p-2 border">Action</th>
            </tr>
          </thead>
          <tbody>
            {pending.map((u) => (
              <tr key={u.uid}>
                <td className="p-2 border">{u.name}</td>
                <td className="p-2 border">{u.email}</td>
                <td className="p-2 border capitalize">{u.requestedRole}</td>
                <td className="p-2 border">
                  <Button
                    size="sm"
                    onClick={() => approve(u)}
                  >
                    Approve
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

