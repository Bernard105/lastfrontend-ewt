import React, { useEffect, useState } from 'react';
import AdminShell from '../../../../shared/ui/AdminShell/AdminShell';
import SurfaceCard from '../../../../shared/ui/SurfaceCard/SurfaceCard';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import { SkeletonCard } from '../../../../shared/ui/Skeleton/Skeleton';
import { adminService } from '../../api/adminService';
import { formatDateTime, priorityLabel, statusLabel } from '../../../../shared/lib/formatters';
import '../../styles/admin.css';

const INITIAL_FILTERS = { q: '', status: '', priority: '', page: 1, page_size: 12 };

export default function AdminTasksPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTasks = async (nextFilters = filters) => {
    setLoading(true);
    try {
      const result = await adminService.listTasks(nextFilters);
      setResponse(result);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [filters.page, filters.status, filters.priority]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextFilters = { ...filters, page: 1 };
    setFilters(nextFilters);
    loadTasks(nextFilters);
  };

  const items = response?.items || [];
  const page = response?.page || filters.page;
  const total = response?.total || 0;
  const pageSize = response?.page_size || filters.page_size;

  return (
    <AdminShell title="Global tasks" subtitle="Platform-wide operational task ledger spanning every workspace. Use this to spot overdue or urgent work without switching tenant context.">
      <div className="admin-grid">
        <SurfaceCard title="Task filters" subtitle="Search globally by task title, SKU or workspace, then narrow by platform-wide status and priority.">
          <form className="admin-toolbar" onSubmit={handleSubmit}>
            <div className="admin-toolbar-group">
              <input type="search" value={filters.q} onChange={(event) => setFilters((current) => ({ ...current, q: event.target.value }))} placeholder="Search tasks or workspaces" />
              <select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value, page: 1 }))}>
                <option value="">All statuses</option>
                <option value="pending">Pending</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
              <select value={filters.priority} onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value, page: 1 }))}>
                <option value="">All priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div className="admin-toolbar-group">
              <button type="submit" className="ui-button ui-button-primary">Apply filters</button>
              <button type="button" className="ui-button ui-button-secondary" onClick={() => { setFilters(INITIAL_FILTERS); loadTasks(INITIAL_FILTERS); }}>Reset</button>
            </div>
          </form>
        </SurfaceCard>

        <SurfaceCard title="Platform task ledger" subtitle={`${total} tasks match the current filters.`} className="admin-table-card">
          {loading ? (
            <SkeletonCard lines={7} />
          ) : error ? (
            <EmptyState icon="⚠" eyebrow="Tasks unavailable" title="Unable to load tasks" description={error} />
          ) : items.length ? (
            <>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Workspace</th>
                      <th>Status</th>
                      <th>Priority</th>
                      <th>People</th>
                      <th>Timeline</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="admin-primary-cell">
                            <strong>{item.title}</strong>
                            <span>{item.sku}</span>
                          </div>
                        </td>
                        <td>{item.workspace_name}</td>
                        <td>
                          <div className="admin-inline-badges">
                            <StatusBadge tone={item.status === 'completed' ? 'success' : item.status === 'in_progress' ? 'warning' : 'neutral'}>{statusLabel(item.status)}</StatusBadge>
                            {item.is_emergency ? <StatusBadge tone="danger">Emergency</StatusBadge> : null}
                          </div>
                        </td>
                        <td>
                          <StatusBadge tone={item.priority === 'urgent' ? 'danger' : item.priority === 'high' ? 'warning' : 'info'}>{priorityLabel(item.priority)}</StatusBadge>
                        </td>
                        <td>
                          <div className="admin-primary-cell">
                            <strong>Creator: {item.created_by?.name || 'Unknown'}</strong>
                            <span>Assignee: {item.assignee?.name || 'Unassigned'}</span>
                          </div>
                        </td>
                        <td>
                          <div className="admin-primary-cell">
                            <strong>Created {formatDateTime(item.created_at)}</strong>
                            <span>{item.completed_at ? `Completed ${formatDateTime(item.completed_at)}` : item.due_at ? `Due ${formatDateTime(item.due_at)}` : 'No deadline'}</span>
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
            <EmptyState icon="☰" eyebrow="No tasks found" title="No platform tasks match the current filters" description="Try widening the search or removing filters." />
          )}
        </SurfaceCard>
      </div>
    </AdminShell>
  );
}
