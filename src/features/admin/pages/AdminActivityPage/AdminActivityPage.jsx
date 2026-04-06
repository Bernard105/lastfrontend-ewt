import React, { useEffect, useState } from 'react';
import AdminShell from '../../../../shared/ui/AdminShell/AdminShell';
import SurfaceCard from '../../../../shared/ui/SurfaceCard/SurfaceCard';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import { SkeletonCard } from '../../../../shared/ui/Skeleton/Skeleton';
import { adminService } from '../../api/adminService';
import { formatDateTime, formatRelativeTime } from '../../../../shared/lib/formatters';
import '../../styles/admin.css';

export default function AdminActivityPage() {
  const [limit, setLimit] = useState(30);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminService.listActivity({ limit })
      .then((result) => {
        if (!active) return;
        setResponse(result);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Unable to load activity.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [limit]);

  const items = response?.items || [];

  return (
    <AdminShell title="Platform activity" subtitle="Derived global event stream for system admins. This is a platform-level operational feed built from real domain events, not a dedicated audit-log subsystem.">
      <div className="admin-grid">
        <SurfaceCard title="Feed controls" subtitle="Increase or reduce the number of recent events visible in the platform activity stream.">
          <div className="admin-toolbar">
            <div className="admin-toolbar-group">
              <select value={limit} onChange={(event) => setLimit(Number(event.target.value) || 30)}>
                <option value={15}>15 events</option>
                <option value={30}>30 events</option>
                <option value={50}>50 events</option>
                <option value={100}>100 events</option>
              </select>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Recent platform events" subtitle="Ordered by event time across users, workspaces, tasks, invitations and social activity.">
          {loading ? (
            <SkeletonCard lines={8} />
          ) : error ? (
            <EmptyState icon="⚠" eyebrow="Activity unavailable" title="Unable to load platform activity" description={error} />
          ) : items.length ? (
            <div className="admin-split-list">
              {items.map((item, index) => (
                <article key={`${item.type}-${item.entity_id || index}-${item.occurred_at}`} className="admin-activity-item">
                  <header>
                    <h3>{item.title}</h3>
                    <StatusBadge tone={item.type.includes('completed') ? 'success' : item.type.includes('invitation') ? 'warning' : 'info'}>
                      {item.entity_type.replaceAll('_', ' ')}
                    </StatusBadge>
                  </header>
                  <p>{item.description}</p>
                  <div className="admin-activity-meta">
                    <span>{formatDateTime(item.occurred_at)}</span>
                    <span>{formatRelativeTime(item.occurred_at)}</span>
                    {item.actor_name ? <span>{item.actor_name}</span> : null}
                    {item.workspace_name ? <span>{item.workspace_name}</span> : null}
                    {item.entity_id ? <span>#{item.entity_id}</span> : null}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState icon="◌" eyebrow="No recent events" title="The activity feed is empty" description="When users, workspaces and tasks become active, the platform feed will populate here." />
          )}
        </SurfaceCard>
      </div>
    </AdminShell>
  );
}
