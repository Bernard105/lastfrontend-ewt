import React, { useEffect, useMemo, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import AppShell from '../../../../shared/ui/AppShell/AppShell';
import SurfaceCard from '../../../../shared/ui/SurfaceCard/SurfaceCard';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import { SkeletonCard } from '../../../../shared/ui/Skeleton/Skeleton';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import TitleWithHelp from '../../../../shared/ui/TitleWithHelp/TitleWithHelp';
import { useTheme } from '../../../../app/providers/ThemeProvider';
import { useWorkspace } from '../../../../app/providers/WorkspaceProvider';
import { taskService } from '../../../../shared/lib/services';
import './AnalyticsPage.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

function SummaryMetric({ label, value, hint, tone = 'neutral' }) {
  return (
    <article className="analytics-metric-card">
      <div className="analytics-metric-top">
        <span>{label}</span>
        <StatusBadge tone={tone}>{tone === 'neutral' ? 'Live' : tone}</StatusBadge>
      </div>
      <strong>{value}</strong>
      <p>{hint}</p>
    </article>
  );
}

function ChartCard({ title, subtitle, helpText, children, className = '', footer = null }) {
  return (
    <SurfaceCard
      title={<TitleWithHelp title={title} helpText={helpText} />}
      subtitle={subtitle}
      className={`analytics-card analytics-chart-card ${className}`.trim()}
    >
      <div className="analytics-chart-shell">
        <div className="analytics-chart-wrap">{children}</div>
        {footer ? <div className="analytics-chart-footer">{footer}</div> : null}
      </div>
    </SurfaceCard>
  );
}

export default function AnalyticsPage() {
  const { activeWorkspace, activeWorkspaceId } = useWorkspace();
  const { isLight } = useTheme();
  const [stats, setStats] = useState(null);
  const [myStats, setMyStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    let active = true;
    setLoading(true);
    Promise.all([
      taskService.getWorkspaceStats(activeWorkspaceId),
      taskService.getMyStats(activeWorkspaceId),
      taskService.listTasks(activeWorkspaceId, { limit: 50 }),
    ])
      .then(([workspaceStats, myTaskStats, taskResponse]) => {
        if (!active) return;
        setStats(workspaceStats);
        setMyStats(myTaskStats);
        setTasks(taskResponse.tasks || []);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Unable to load analytics');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeWorkspaceId]);

  const palette = useMemo(() => (
    isLight
      ? ['rgba(44, 119, 255, 0.88)', 'rgba(90, 168, 255, 0.88)', 'rgba(255, 178, 66, 0.88)', 'rgba(255, 107, 107, 0.88)', 'rgba(140, 152, 169, 0.8)']
      : ['rgba(106, 203, 255, 0.88)', 'rgba(77, 140, 255, 0.88)', 'rgba(255, 188, 92, 0.88)', 'rgba(255, 118, 118, 0.88)', 'rgba(164, 192, 255, 0.72)']
  ), [isLight]);

  const chartTextColor = isLight ? '#607089' : '#97a6bc';
  const chartGridColor = isLight ? 'rgba(120, 138, 160, 0.18)' : 'rgba(148, 163, 184, 0.12)';

  const priorityBreakdown = useMemo(() => {
    const summary = { low: 0, medium: 0, high: 0, urgent: 0 };
    tasks.forEach((task) => {
      summary[task.priority] = (summary[task.priority] || 0) + 1;
    });
    return summary;
  }, [tasks]);

  const deadlineBuckets = useMemo(() => {
    const summary = {
      overdue: 0,
      today: 0,
      thisWeek: 0,
      later: 0,
      noDeadline: 0,
    };

    const now = new Date();
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);
    const endOfWeek = new Date(now);
    endOfWeek.setDate(endOfWeek.getDate() + 7);
    endOfWeek.setHours(23, 59, 59, 999);

    tasks.forEach((task) => {
      const raw = task.due_at || task.due_date;
      if (!raw) {
        summary.noDeadline += 1;
        return;
      }

      const due = new Date(raw);
      if (Number.isNaN(due.getTime())) {
        summary.noDeadline += 1;
        return;
      }

      if (due < now) {
        summary.overdue += 1;
      } else if (due <= endOfToday) {
        summary.today += 1;
      } else if (due <= endOfWeek) {
        summary.thisWeek += 1;
      } else {
        summary.later += 1;
      }
    });

    return summary;
  }, [tasks]);

  const workloadSignals = useMemo(() => {
    const summary = {
      emergency: 0,
      support: 0,
      unassigned: 0,
      completed: 0,
    };

    tasks.forEach((task) => {
      if (task.is_emergency) summary.emergency += 1;
      if (task.support_requested_from) summary.support += 1;
      if (!task.assignee?.id) summary.unassigned += 1;
      if (task.status === 'completed') summary.completed += 1;
    });

    return summary;
  }, [tasks]);

  const completionRate = useMemo(() => {
    if (!stats?.total) return 0;
    return Math.round(((stats.completed || 0) / stats.total) * 100);
  }, [stats]);

  const myLoadShare = useMemo(() => {
    if (!stats?.total || !myStats?.total) return 0;
    return Math.round((myStats.total / stats.total) * 100);
  }, [myStats, stats]);

  const statusChartData = useMemo(() => ({
    labels: ['Pending', 'In progress', 'Completed', 'Overdue'],
    datasets: [
      {
        label: 'Tasks',
        data: [stats?.pending ?? 0, stats?.in_progress ?? 0, stats?.completed ?? 0, stats?.overdue ?? 0],
        backgroundColor: palette.slice(0, 4),
        borderRadius: 14,
        borderSkipped: false,
        maxBarThickness: 56,
      },
    ],
  }), [palette, stats]);

  const priorityChartData = useMemo(() => ({
    labels: ['Low', 'Medium', 'High', 'Urgent'],
    datasets: [
      {
        label: 'Priority mix',
        data: [priorityBreakdown.low, priorityBreakdown.medium, priorityBreakdown.high, priorityBreakdown.urgent],
        backgroundColor: palette.slice(0, 4),
        borderWidth: 0,
        hoverOffset: 6,
      },
    ],
  }), [palette, priorityBreakdown]);

  const deadlineChartData = useMemo(() => ({
    labels: ['Overdue', 'Today', 'This week', 'Later', 'No deadline'],
    datasets: [
      {
        label: 'Tasks',
        data: [
          deadlineBuckets.overdue,
          deadlineBuckets.today,
          deadlineBuckets.thisWeek,
          deadlineBuckets.later,
          deadlineBuckets.noDeadline,
        ],
        backgroundColor: palette,
        borderRadius: 14,
        borderSkipped: false,
        maxBarThickness: 22,
      },
    ],
  }), [deadlineBuckets, palette]);

  const barChartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: chartTextColor },
      },
      y: {
        beginAtZero: true,
        ticks: { color: chartTextColor, precision: 0 },
        grid: { color: chartGridColor },
      },
    },
  }), [chartGridColor, chartTextColor]);

  const horizontalBarOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true },
    },
    scales: {
      x: {
        beginAtZero: true,
        ticks: { color: chartTextColor, precision: 0 },
        grid: { color: chartGridColor },
      },
      y: {
        ticks: { color: chartTextColor },
        grid: { display: false },
      },
    },
  }), [chartGridColor, chartTextColor]);

  const doughnutOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          pointStyle: 'circle',
          color: chartTextColor,
          boxWidth: 10,
          padding: 16,
        },
      },
      tooltip: { enabled: true },
    },
  }), [chartTextColor]);

  if (!activeWorkspace) {
    return (
      <AppShell title="Analytics" subtitle="Select a workspace first.">
        <EmptyState
          icon="◫"
          eyebrow="Analytics needs context"
          title="Choose a workspace to view statistics"
          description="Analytics needs an active workspace so deeper delivery patterns can be calculated from task data."
        />
      </AppShell>
    );
  }

  return (
    <AppShell title="Analytics" subtitle={`Deeper delivery analysis for ${activeWorkspace.name}.`}>
      {error ? (
        <div className="ui-alert ui-alert-error">
          <span className="ui-status-dot danger" aria-hidden="true" />
          <div>
            <strong>Analytics unavailable</strong>
            <p>{error}</p>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="analytics-loading-grid">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
          <SkeletonCard lines={5} />
          <SkeletonCard lines={5} />
        </div>
      ) : (
        <>
          <section className="analytics-metric-grid">
            <SummaryMetric
              label="Workspace completion"
              value={`${completionRate}%`}
              hint={`${stats?.completed ?? 0} of ${stats?.total ?? 0} tasks are completed.`}
              tone="success"
            />
            <SummaryMetric
              label="Overdue tasks"
              value={stats?.overdue ?? 0}
              hint="Track this first to reduce missed commitments."
              tone={(stats?.overdue ?? 0) > 0 ? 'danger' : 'info'}
            />
            <SummaryMetric
              label="My workload"
              value={myStats?.total ?? 0}
              hint={`${myLoadShare}% of visible workspace tasks are assigned to you.`}
              tone="info"
            />
            <SummaryMetric
              label="Support requests"
              value={workloadSignals.support}
              hint={`${workloadSignals.emergency} emergency task(s) are also active right now.`}
              tone={workloadSignals.support ? 'warning' : 'neutral'}
            />
          </section>

          <section className="analytics-chart-grid">
            <ChartCard
              title="Delivery status"
              subtitle="Best viewed as a bar chart so count differences remain readable at a glance."
              helpText="Compares the main task states returned by the workspace statistics endpoint."
              className="analytics-span-2"
              footer={(
                <div className="analytics-inline-summary">
                  <span><strong>{stats?.pending ?? 0}</strong> pending</span>
                  <span><strong>{stats?.in_progress ?? 0}</strong> in progress</span>
                  <span><strong>{stats?.completed ?? 0}</strong> completed</span>
                  <span><strong>{stats?.overdue ?? 0}</strong> overdue</span>
                </div>
              )}
            >
              <Bar data={statusChartData} options={barChartOptions} />
            </ChartCard>

            <ChartCard
              title="Priority mix"
              subtitle="A doughnut chart highlights the current proportion of low to urgent work without crowding the page."
              helpText="Uses the loaded task list to show how urgency is distributed."
              footer={(
                <div className="analytics-priority-legend">
                  {Object.entries(priorityBreakdown).map(([priority, count]) => (
                    <div key={priority} className="analytics-priority-pill">
                      <span>{priority}</span>
                      <strong>{count}</strong>
                    </div>
                  ))}
                </div>
              )}
            >
              <Doughnut data={priorityChartData} options={doughnutOptions} />
            </ChartCard>

            <ChartCard
              title="Deadline pressure"
              subtitle="A horizontal bar keeps labels readable while showing where scheduling risk is building."
              helpText="Highlights the spread of overdue, same-day, this-week and later deadlines, plus tasks without a deadline."
            >
              <Bar data={deadlineChartData} options={horizontalBarOptions} />
            </ChartCard>

            <SurfaceCard
              title={<TitleWithHelp title="Operational highlights" helpText="A compact summary card keeps important exceptions readable without turning every metric into a chart." />}
              subtitle="A compact readout of exceptions and imbalances that deserve a closer look."
              className="analytics-card"
            >
              <div className="analytics-signal-list">
                <div className="analytics-signal-row">
                  <span>Unassigned tasks</span>
                  <strong>{workloadSignals.unassigned}</strong>
                </div>
                <div className="analytics-signal-row">
                  <span>Completed in loaded set</span>
                  <strong>{workloadSignals.completed}</strong>
                </div>
                <div className="analytics-signal-row">
                  <span>Emergency work</span>
                  <strong>{workloadSignals.emergency}</strong>
                </div>
                <div className="analytics-signal-row">
                  <span>No deadline set</span>
                  <strong>{deadlineBuckets.noDeadline}</strong>
                </div>
              </div>
            </SurfaceCard>
          </section>
        </>
      )}
    </AppShell>
  );
}
