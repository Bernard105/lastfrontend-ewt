import React, { useEffect, useState } from 'react';
import AdminShell from '../../../../shared/ui/AdminShell/AdminShell';
import SurfaceCard from '../../../../shared/ui/SurfaceCard/SurfaceCard';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import { SkeletonCard } from '../../../../shared/ui/Skeleton/Skeleton';
import { adminService } from '../../api/adminService';
import { formatDateTime, formatRelativeTime } from '../../../../shared/lib/formatters';
import { useToast } from '../../../../shared/ui/ToastProvider/ToastProvider';
import { useConfirmDialog } from '../../../../shared/ui/ConfirmDialogProvider/ConfirmDialogProvider';
import { useAuth } from '../../../../app/providers/AuthProvider';
import '../../styles/admin.css';

const INITIAL_FILTERS = { q: '', system_admin: '', sort_by: 'created_at', page: 1, page_size: 12 };

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const { confirm } = useConfirmDialog();
  const { user: currentUser, refreshProfile } = useAuth();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyUserId, setBusyUserId] = useState(null);

  const loadUsers = async (nextFilters = filters) => {
    setLoading(true);
    try {
      const result = await adminService.listUsers(nextFilters);
      setResponse(result);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [filters.page, filters.system_admin, filters.sort_by]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setFilters((current) => ({ ...current, page: 1 }));
    loadUsers({ ...filters, page: 1 });
  };

  const handleSystemAdminToggle = async (targetUser) => {
    const nextValue = !targetUser.is_system_admin;
    const approved = await confirm({
      title: nextValue ? 'Grant system admin access?' : 'Remove system admin access?',
      description: nextValue
        ? `This will allow ${targetUser.name} to access all platform-wide admin routes and data.`
        : `This will revoke platform-wide admin access from ${targetUser.name}. Workspace roles remain unchanged.`,
      confirmLabel: nextValue ? 'Grant access' : 'Remove access',
      tone: nextValue ? 'default' : 'danger',
    });

    if (!approved) return;

    try {
      setBusyUserId(targetUser.id);
      const result = await adminService.setSystemAdmin(targetUser.id, nextValue);
      await loadUsers();
      if (targetUser.id === currentUser?.id) {
        await refreshProfile().catch(() => {});
      }
      showToast({ tone: 'success', title: 'System admin access updated', description: result.message });
    } catch (err) {
      showToast({ tone: 'error', title: 'Unable to update system admin access', description: err.message || 'Please try again.' });
    } finally {
      setBusyUserId(null);
    }
  };

  const items = response?.items || [];
  const page = response?.page || filters.page;
  const total = response?.total || 0;
  const pageSize = response?.page_size || filters.page_size;
  const hasPrevious = page > 1;
  const hasNext = page * pageSize < total;

  return (
    <AdminShell title="Global users" subtitle="Cross-platform user directory for platform admins. This is where system-admin elevation is controlled, independent of workspace membership.">
      <div className="admin-grid">
        <SurfaceCard title="Directory filters" subtitle="Search globally by name, email or public ID. Sort and filter by system-admin state without narrowing to a single workspace.">
          <form className="admin-toolbar" onSubmit={handleSearchSubmit}>
            <div className="admin-toolbar-group">
              <input
                type="search"
                value={filters.q}
                onChange={(event) => setFilters((current) => ({ ...current, q: event.target.value }))}
                placeholder="Search users by name, email or public ID"
              />
              <select value={filters.system_admin} onChange={(event) => setFilters((current) => ({ ...current, system_admin: event.target.value, page: 1 }))}>
                <option value="">All access levels</option>
                <option value="true">System admins only</option>
                <option value="false">Non-admin users only</option>
              </select>
              <select value={filters.sort_by} onChange={(event) => setFilters((current) => ({ ...current, sort_by: event.target.value, page: 1 }))}>
                <option value="created_at">Newest users</option>
                <option value="last_seen">Most recent sessions</option>
                <option value="workspace_count">Most workspace memberships</option>
                <option value="name">Name</option>
              </select>
            </div>
            <div className="admin-toolbar-group">
              <button type="submit" className="ui-button ui-button-primary">Apply filters</button>
              <button type="button" className="ui-button ui-button-secondary" onClick={() => { setFilters(INITIAL_FILTERS); loadUsers(INITIAL_FILTERS); }}>Reset</button>
            </div>
          </form>
        </SurfaceCard>

        <SurfaceCard title="Platform users" subtitle={`${total} users match the current filters.`} className="admin-table-card">
          {loading ? (
            <SkeletonCard lines={7} />
          ) : error ? (
            <EmptyState icon="⚠" eyebrow="Users unavailable" title="Unable to load users" description={error} />
          ) : items.length ? (
            <>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Platform access</th>
                      <th>Workspace footprint</th>
                      <th>Task footprint</th>
                      <th>Sessions</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="admin-primary-cell">
                            <strong>{item.name}</strong>
                            <span>{item.email}</span>
                            {item.public_user_id ? <span>{item.public_user_id}</span> : null}
                          </div>
                        </td>
                        <td>
                          <div className="admin-inline-badges">
                            <StatusBadge tone={item.is_system_admin ? 'warning' : 'neutral'}>
                              {item.is_system_admin ? 'System admin' : 'Standard user'}
                            </StatusBadge>
                          </div>
                        </td>
                        <td>
                          <div className="admin-primary-cell">
                            <strong>{item.workspace_count} memberships</strong>
                            <span>{item.owned_workspace_count} owned workspaces</span>
                          </div>
                        </td>
                        <td>
                          <div className="admin-primary-cell">
                            <strong>{item.created_task_count} created</strong>
                            <span>{item.assigned_task_count} assigned</span>
                          </div>
                        </td>
                        <td>
                          <div className="admin-primary-cell">
                            <strong>{item.active_session_count} active</strong>
                            <span>{item.last_seen_at ? `${formatRelativeTime(item.last_seen_at)} · ${formatDateTime(item.last_seen_at)}` : 'No sessions yet'}</span>
                          </div>
                        </td>
                        <td>{formatDateTime(item.created_at)}</td>
                        <td>
                          <div className="admin-inline-actions">
                            <button
                              type="button"
                              className={`ui-button ${item.is_system_admin ? 'ui-button-danger' : 'ui-button-primary'}`}
                              disabled={busyUserId === item.id}
                              onClick={() => handleSystemAdminToggle(item)}
                            >
                              {busyUserId === item.id ? 'Updating…' : item.is_system_admin ? 'Remove system admin' : 'Grant system admin'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="admin-pagination">
                <span className="admin-pagination-note">Page {page} · Showing up to {pageSize} rows</span>
                <div className="admin-pagination-controls">
                  <button type="button" className="ui-button ui-button-secondary" disabled={!hasPrevious} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}>Previous</button>
                  <button type="button" className="ui-button ui-button-secondary" disabled={!hasNext} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}>Next</button>
                </div>
              </div>
            </>
          ) : (
            <EmptyState icon="👥" eyebrow="No users found" title="No platform users match the current filters" description="Try widening the search scope or resetting filters." />
          )}
        </SurfaceCard>
      </div>
    </AdminShell>
  );
}
