import React, { useEffect, useMemo, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import AdminShell from '../../../../shared/ui/AdminShell/AdminShell';
import SurfaceCard from '../../../../shared/ui/SurfaceCard/SurfaceCard';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import { SkeletonCard } from '../../../../shared/ui/Skeleton/Skeleton';
import { adminService } from '../../api/adminService';
import { formatDateTime, formatRelativeTime } from '../../../../shared/lib/formatters';
import './AdminOverviewPage.css';
import '../../styles/admin.css';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler);

function MetricCard({ label, value, detail, tone = 'info' }) {
  return (
    <article className="admin-metric-card">
      <header>
        <span>{label}</span>
        <StatusBadge tone={tone}>{tone === 'info' ? 'Live' : tone}</StatusBadge>
      </header>
      <strong>{value}</strong>
      <p>{detail}</p>
    </article>
  );
}

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminService.getOverview()
      .then((response) => {
        if (!active) return;
        setData(response);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Unable to load platform overview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = data?.stats || {};

  const userGrowthChart = useMemo(() => ({
    labels: (data?.user_growth || []).map((item) => item.date),
    datasets: [
      {
        label: 'New users',
        data: (data?.user_growth || []).map((item) => item.value),
        borderColor: '#4d8cff',
        backgroundColor: 'rgba(77, 140, 255, 0.18)',
        fill: true,
        tension: 0.35,
      },
    ],
  }), [data?.user_growth]);

  const workspaceGrowthChart = useMemo(() => ({
    labels: (data?.workspace_growth || []).map((item) => item.date),
    datasets: [
      {
        label: 'New workspaces',
        data: (data?.workspace_growth || []).map((item) => item.value),
        backgroundColor: 'rgba(106, 203, 255, 0.72)',
        borderRadius: 10,
      },
    ],
  }), [data?.workspace_growth]);

  const taskFlowChart = useMemo(() => ({
    labels: (data?.task_flow || []).map((item) => item.date),
    datasets: [
      {
        label: 'Tasks created',
        data: (data?.task_flow || []).map((item) => item.created),
        borderColor: '#6acbff',
        backgroundColor: 'rgba(106, 203, 255, 0.12)',
        tension: 0.32,
        fill: true,
      },
      {
        label: 'Tasks completed',
        data: (data?.task_flow || []).map((item) => item.completed),
        borderColor: '#67daa6',
        backgroundColor: 'rgba(103, 218, 166, 0.12)',
        tension: 0.32,
        fill: true,
      },
    ],
  }), [data?.task_flow]);

  const taskStatusChart = useMemo(() => ({
    labels: (data?.task_status_distribution || []).map((item) => item.label),
    datasets: [
      {
        data: (data?.task_status_distribution || []).map((item) => item.value),
        backgroundColor: ['#4d8cff', '#6acbff', '#67daa6', '#ff8e8e'],
        borderWidth: 0,
      },
    ],
  }), [data?.task_status_distribution]);

  const taskPriorityChart = useMemo(() => ({
    labels: (data?.task_priority_distribution || []).map((item) => item.label),
    datasets: [
      {
        data: (data?.task_priority_distribution || []).map((item) => item.value),
        backgroundColor: ['#6acbff', '#4d8cff', '#f5c670', '#ff8e8e'],
        borderWidth: 0,
      },
    ],
  }), [data?.task_priority_distribution]);

  const industryChart = useMemo(() => ({
    labels: (data?.workspace_industry_distribution || []).map((item) => item.label),
    datasets: [
      {
        label: 'Workspaces',
        data: (data?.workspace_industry_distribution || []).map((item) => item.value),
        backgroundColor: 'rgba(77, 140, 255, 0.7)',
        borderRadius: 12,
      },
    ],
  }), [data?.workspace_industry_distribution]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' },
    },
  };

  const metricCards = [
    {
      label: 'Users',
      value: stats.total_users ?? 0,
      detail: `${stats.verified_users ?? 0} verified · ${stats.system_admins ?? 0} system admins`,
      tone: 'info',
    },
    {
      label: 'Workspaces',
      value: stats.total_workspaces ?? 0,
      detail: `${stats.active_workspaces_30d ?? 0} active in the last 30 days`,
      tone: 'success',
    },
    {
      label: 'Tasks',
      value: stats.total_tasks ?? 0,
      detail: `${stats.completed_tasks ?? 0} completed · ${stats.overdue_tasks ?? 0} overdue`,
      tone: 'warning',
    },
    {
      label: 'Operations',
      value: stats.active_sessions ?? 0,
      detail: `${stats.messages_last_7d ?? 0} chat messages in the last 7 days`,
      tone: 'info',
    },
    {
      label: 'Urgent tasks',
      value: stats.urgent_tasks ?? 0,
      detail: 'Platform-wide urgent backlog requiring attention.',
      tone: 'danger',
    },
    {
      label: 'Pending invitations',
      value: stats.pending_invitations ?? 0,
      detail: 'Outstanding workspace invites across the platform.',
      tone: 'warning',
    },
    {
      label: 'Pending friend requests',
      value: stats.pending_friend_requests ?? 0,
      detail: 'Open social connection requests still awaiting action.',
      tone: 'info',
    },
    {
      label: 'Live sessions',
      value: stats.active_sessions ?? 0,
      detail: 'Distinct users with an active session token.',
      tone: 'success',
    },
  ];

  return (
    <AdminShell
      title="Platform overview"
      subtitle="Global control-plane dashboard for the full platform. This view is intentionally separate from any single workspace or local admin surface."
      actions={<StatusBadge tone="warning">System admin scope</StatusBadge>}
    >
      <div className="admin-grid">
        <div className="admin-callout">
          <strong>Scope check</strong>
          <p>
            This codebase originally exposed workspace owner/admin roles only. The new `/admin` area now runs on a dedicated
            platform-level permission (`is_system_admin`) and shows only global cross-workspace data.
          </p>
        </div>

        {error ? (
          <EmptyState
            icon="⚠"
            eyebrow="Overview unavailable"
            title="Unable to load platform overview"
            description={error}
          />
        ) : null}

        <section className="admin-metrics-grid">
          {loading
            ? Array.from({ length: 8 }).map((_, index) => <SkeletonCard key={index} compact />)
            : metricCards.map((card) => <MetricCard key={card.label} {...card} />)}
        </section>

        <section className="admin-grid columns-2">
          <SurfaceCard title="User growth" subtitle="Daily account creation across the entire platform." className="admin-chart-card">
            {loading ? <SkeletonCard lines={6} /> : <div className="admin-chart-wrap"><Line data={userGrowthChart} options={chartOptions} /></div>}
          </SurfaceCard>

          <SurfaceCard title="Workspace growth" subtitle="New workspace creation trend at platform scope." className="admin-chart-card">
            {loading ? <SkeletonCard lines={6} /> : <div className="admin-chart-wrap"><Bar data={workspaceGrowthChart} options={chartOptions} /></div>}
          </SurfaceCard>
        </section>

        <section className="admin-grid columns-3">
          <SurfaceCard title="Task flow" subtitle="Created vs completed tasks over the last 14 days." className="admin-chart-card compact">
            {loading ? <SkeletonCard lines={5} /> : <div className="admin-chart-wrap"><Line data={taskFlowChart} options={chartOptions} /></div>}
          </SurfaceCard>

          <SurfaceCard title="Task status mix" subtitle="Current platform-wide task status composition." className="admin-chart-card compact">
            {loading ? <SkeletonCard lines={5} /> : <div className="admin-chart-wrap"><Doughnut data={taskStatusChart} options={chartOptions} /></div>}
          </SurfaceCard>

          <SurfaceCard title="Task priority mix" subtitle="Priority pressure across all workspaces." className="admin-chart-card compact">
            {loading ? <SkeletonCard lines={5} /> : <div className="admin-chart-wrap"><Doughnut data={taskPriorityChart} options={chartOptions} /></div>}
          </SurfaceCard>
        </section>

        <section className="admin-grid columns-2">
          <SurfaceCard title="Workspace industry distribution" subtitle="Current spread of workspace verticals from real workspace metadata." className="admin-chart-card compact">
            {loading ? <SkeletonCard lines={5} /> : <div className="admin-chart-wrap"><Bar data={industryChart} options={chartOptions} /></div>}
          </SurfaceCard>

          <SurfaceCard title="Top workspaces" subtitle="Highest-volume workspaces by task load and team size.">
            {loading ? (
              <SkeletonCard lines={5} />
            ) : (data?.top_workspaces || []).length ? (
              <div className="admin-split-list">
                {data.top_workspaces.map((workspace) => (
                  <article key={workspace.id} className="admin-top-workspace-row">
                    <header>
                      <h3>{workspace.name}</h3>
                      <StatusBadge tone={workspace.completion_rate >= 70 ? 'success' : workspace.completion_rate >= 40 ? 'warning' : 'danger'}>
                        {workspace.completion_rate}% complete
                      </StatusBadge>
                    </header>
                    <p>Owned by {workspace.owner_name} · Created {formatDateTime(workspace.created_at, { hour: undefined, minute: undefined })}</p>
                    <div className="admin-top-workspace-meta">
                      <span>{workspace.member_count} members</span>
                      <span>{workspace.task_count} tasks</span>
                      <span>{workspace.pending_invitations} pending invites</span>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState
                icon="▣"
                eyebrow="No workspace activity"
                title="Workspace leaderboard is empty"
                description="Once workspaces, members and tasks exist, the platform overview will surface them here."
              />
            )}
          </SurfaceCard>
        </section>

        <SurfaceCard title="Recent platform activity" subtitle="Derived operational feed based on real system events. This is not a full audit log table because the codebase does not currently store one.">
          {loading ? (
            <SkeletonCard lines={6} />
          ) : (data?.recent_activity || []).length ? (
            <div className="admin-split-list">
              {data.recent_activity.map((item, index) => (
                <article key={`${item.type}-${item.entity_id || index}-${item.occurred_at}`} className="admin-activity-item">
                  <header>
                    <h3>{item.title}</h3>
                    <StatusBadge tone={item.type.includes('completed') ? 'success' : item.type.includes('invitation') ? 'warning' : 'info'}>
                      {item.type.replaceAll('_', ' ')}
                    </StatusBadge>
                  </header>
                  <p>{item.description}</p>
                  <div className="admin-activity-meta">
                    <span>{formatDateTime(item.occurred_at)}</span>
                    <span>{formatRelativeTime(item.occurred_at)}</span>
                    {item.workspace_name ? <span>{item.workspace_name}</span> : null}
                    {item.actor_name ? <span>{item.actor_name}</span> : null}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="◌"
              eyebrow="No recent events"
              title="Platform activity feed is empty"
              description="As users, workspaces and tasks are created, operational events will appear here."
            />
          )}
        </SurfaceCard>
      </div>
    </AdminShell>
  );
}
