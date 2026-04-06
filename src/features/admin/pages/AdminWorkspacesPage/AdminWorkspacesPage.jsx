import React, { useEffect, useState } from 'react';
import AdminShell from '../../../../shared/ui/AdminShell/AdminShell';
import SurfaceCard from '../../../../shared/ui/SurfaceCard/SurfaceCard';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import { SkeletonCard } from '../../../../shared/ui/Skeleton/Skeleton';
import { adminService } from '../../api/adminService';
import { formatDateTime, formatRelativeTime } from '../../../../shared/lib/formatters';
import '../../styles/admin.css';

const INITIAL_FILTERS = { q: '', sort_by: 'created_at', page: 1, page_size: 12 };

export default function AdminWorkspacesPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWorkspaces = async (nextFilters = filters) => {
    setLoading(true);
    try {
      const result = await adminService.listWorkspaces(nextFilters);
      setResponse(result);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load workspaces.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspaces();
  }, [filters.page, filters.sort_by]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextFilters = { ...filters, page: 1 };
    setFilters(nextFilters);
    loadWorkspaces(nextFilters);
  };

  const items = response?.items || [];
  const page = response?.page || filters.page;
  const total = response?.total || 0;
  const pageSize = response?.page_size || filters.page_size;

  return (
    <AdminShell title="Global workspaces" subtitle="Cross-tenant workspace inventory for platform admins. This view aggregates ownership, membership, task volume and invitation pressure at global scope.">
      <div className="admin-grid">
        <SurfaceCard title="Workspace filters" subtitle="Search by workspace name, namespace or vertical, then sort by creation date, team size or task volume.">
          <form className="admin-toolbar" onSubmit={handleSubmit}>
            <div className="admin-toolbar-group">
              <input type="search" value={filters.q} onChange={(event) => setFilters((current) => ({ ...current, q: event.target.value }))} placeholder="Search workspaces" />
              <select value={filters.sort_by} onChange={(event) => setFilters((current) => ({ ...current, sort_by: event.target.value, page: 1 }))}>
                <option value="created_at">Newest workspaces</option>
                <option value="members">Largest teams</option>
                <option value="tasks">Highest task volume</option>
                <option value="name">Name</option>
              </select>
            </div>
            <div className="admin-toolbar-group">
              <button type="submit" className="ui-button ui-button-primary">Apply filters</button>
              <button type="button" className="ui-button ui-button-secondary" onClick={() => { setFilters(INITIAL_FILTERS); loadWorkspaces(INITIAL_FILTERS); }}>Reset</button>
            </div>
          </form>
        </SurfaceCard>

        <SurfaceCard title="Workspace inventory" subtitle={`${total} workspaces match the current filters.`} className="admin-table-card">
          {loading ? (
            <SkeletonCard lines={7} />
          ) : error ? (
            <EmptyState icon="⚠" eyebrow="Workspaces unavailable" title="Unable to load workspaces" description={error} />
          ) : items.length ? (
            <>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Workspace</th>
                      <th>Ownership</th>
                      <th>Team shape</th>
                      <th>Task load</th>
                      <th>Invitations</th>
                      <th>Freshness</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="admin-primary-cell">
                            <strong>{item.name}</strong>
                            <span>{item.domain_namespace || 'No namespace'} · {item.industry_vertical || 'Unspecified vertical'}</span>
                          </div>
                        </td>
                        <td>
                          <div className="admin-primary-cell">
                            <strong>{item.owner_name}</strong>
                            <span>Created {formatDateTime(item.created_at)}</span>
                          </div>
                        </td>
                        <td>
                          <div className="admin-primary-cell">
                            <strong>{item.member_count} members</strong>
                            <span>{item.admin_count} elevated workspace roles</span>
                          </div>
                        </td>
                        <td>
                          <div className="admin-inline-badges">
                            <StatusBadge tone={item.task_count > 20 ? 'warning' : 'info'}>{item.task_count} tasks</StatusBadge>
                          </div>
                        </td>
                        <td>
                          <div className="admin-inline-badges">
                            <StatusBadge tone={item.pending_invitations > 0 ? 'warning' : 'neutral'}>{item.pending_invitations} pending</StatusBadge>
                          </div>
                        </td>
                        <td>
                          <div className="admin-primary-cell">
                            <strong>{item.updated_at ? formatRelativeTime(item.updated_at) : 'No updates yet'}</strong>
                            <span>{item.latest_task_at ? `Latest task ${formatDateTime(item.latest_task_at)}` : 'No tasks yet'}</span>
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
                  <button type="button" className="ui-button ui-button-secondary" disabled={page <= 1} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}>Previous</button>
                  <button type="button" className="ui-button ui-button-secondary" disabled={page * pageSize >= total} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}>Next</button>
                </div>
              </div>
            </>
          ) : (
            <EmptyState icon="▣" eyebrow="No workspaces found" title="No workspaces match the current filters" description="Try a broader search or reset the filters." />
          )}
        </SurfaceCard>
      </div>
    </AdminShell>
  );
}
