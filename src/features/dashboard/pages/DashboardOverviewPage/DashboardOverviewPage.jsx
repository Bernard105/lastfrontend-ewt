import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import TitleWithHelp from '../../../../shared/ui/TitleWithHelp/TitleWithHelp';
import AppButton from '../../../../shared/ui/AppButton/AppButton';
import ActionLauncher from '../../../../shared/ui/ActionLauncher/ActionLauncher';
import OverflowMenu from '../../../../shared/ui/OverflowMenu/OverflowMenu';
import { SkeletonCard } from '../../../../shared/ui/Skeleton/Skeleton';
import { useWorkspace } from '../../../../app/providers/WorkspaceProvider';
import { useRealtime } from '../../../../app/providers/RealtimeProvider';
import { taskService, workspaceService } from '../../../../shared/lib/services';
import {
  formatTaskDeadline,
  formatRelativeTime,
  priorityLabel,
  statusLabel,
  statusTone,
} from '../../../../shared/lib/formatters';
import { ROUTES } from '../../../../app/router/routes';
import './DashboardOverviewPage.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const chartPalette = ['rgba(106, 203, 255, 0.85)', 'rgba(77, 140, 255, 0.82)', 'rgba(245, 198, 112, 0.82)', 'rgba(148, 163, 184, 0.82)', 'rgba(164, 192, 255, 0.72)'];

function ChartShell({ title, helpText, children, footer }) {
  return (
    <SurfaceCard title={<TitleWithHelp title={title} helpText={helpText} />} className="dashboard-chart-card">
      <div className="dashboard-chart-body">{children}</div>
      {footer ? <div className="dashboard-chart-footer">{footer}</div> : null}
    </SurfaceCard>
  );
}

export default function DashboardOverviewPage() {
  const navigate = useNavigate();
  const { activeWorkspace, activeWorkspaceId } = useWorkspace();
  const { unreadCount, totalUnreadMessages } = useRealtime();

  const [stats, setStats] = useState(null);
  const [myStats, setMyStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    if (!activeWorkspaceId) {
      setStats(null);
      setMyStats(null);
      setTasks([]);
      setMembers([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    Promise.all([
      taskService.getWorkspaceStats(activeWorkspaceId),
      taskService.getMyStats(activeWorkspaceId),
      taskService.listTasks(activeWorkspaceId, { limit: 8 }),
      workspaceService.listMembers(activeWorkspaceId),
    ])
      .then(([workspaceStats, myTaskStats, taskResponse, memberResponse]) => {
        if (!active) return;
        setStats(workspaceStats);
        setMyStats(myTaskStats);
        setTasks(taskResponse.tasks || []);
        setMembers(memberResponse.members || []);
        setMessage('');
      })
      .catch((error) => {
        if (!active) return;
        setMessage(error.message || 'Unable to load dashboard data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeWorkspaceId]);

  const completionRate = useMemo(() => {
    if (!stats?.total) return 0;
    return Math.round((stats.completed / stats.total) * 100);
  }, [stats]);

  const emergencyCount = useMemo(() => tasks.filter((task) => task.is_emergency).length, [tasks]);
  const supportCount = useMemo(() => tasks.filter((task) => task.support_requested_from).length, [tasks]);
  const unreadSignals = unreadCount + totalUnreadMessages;

  const priorityCounts = useMemo(() => {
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
      next3Days: 0,
      later: 0,
      noDeadline: 0,
    };

    const now = new Date();
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);
    const nextThreeDays = new Date(now);
    nextThreeDays.setDate(nextThreeDays.getDate() + 3);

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
      } else if (due <= nextThreeDays) {
        summary.next3Days += 1;
      } else {
        summary.later += 1;
      }
    });

    return summary;
  }, [tasks]);

  const memberSummary = useMemo(() => ({
    total: members.length,
    owners: members.filter((member) => member.role === 'owner').length,
    admins: members.filter((member) => member.role === 'admin').length,
  }), [members]);

  const dashboardHighlights = useMemo(() => ([
    {
      label: 'Completion rate',
      value: `${completionRate}%`,
      meta: `${stats?.completed ?? 0} completed of ${stats?.total ?? 0}`,
      tone: completionRate >= 70 ? 'success' : completionRate >= 40 ? 'warning' : 'neutral',
    },
    {
      label: 'Needs attention',
      value: `${(stats?.overdue ?? 0) + priorityCounts.urgent}`,
      meta: `${stats?.overdue ?? 0} overdue • ${priorityCounts.urgent} urgent`,
      tone: (stats?.overdue ?? 0) + priorityCounts.urgent ? 'warning' : 'neutral',
    },
    {
      label: 'Unread signals',
      value: unreadSignals,
      meta: `${unreadCount} notifications • ${totalUnreadMessages} messages`,
      tone: unreadSignals ? 'warning' : 'neutral',
    },
    {
      label: 'Team coverage',
      value: memberSummary.total,
      meta: `${memberSummary.owners} owner • ${memberSummary.admins} admin`,
      tone: memberSummary.total > 1 ? 'info' : 'neutral',
    },
  ]), [completionRate, memberSummary, priorityCounts.urgent, stats, totalUnreadMessages, unreadCount, unreadSignals]);

  const priorityFocus = useMemo(() => {
    if (stats?.overdue) {
      return {
        title: 'Overdue tasks need the first review',
        description: `${stats.overdue} task(s) have already passed their due date. Start in the task queue, reassign blockers and confirm the next delivery step.`,
        tone: 'warning',
      };
    }

    if (priorityCounts.urgent) {
      return {
        title: 'Urgent work is active in the queue',
        description: `${priorityCounts.urgent} urgent task(s) and ${emergencyCount} emergency-marked item(s) are visible right now. Use Dashboard to triage before moving into full task management.`,
        tone: 'warning',
      };
    }

    if (unreadSignals) {
      return {
        title: 'There are unread collaboration signals',
        description: `${unreadSignals} unread signal(s) may change delivery priorities. Review notifications and direct messages before planning the next step.`,
        tone: 'info',
      };
    }

    return {
      title: 'Operational snapshot looks stable',
      description: 'No major urgency is visible from the current task queue. This is a good moment to review throughput and member coverage before planning the next sprint move.',
      tone: 'success',
    };
  }, [emergencyCount, priorityCounts.urgent, stats?.overdue, unreadSignals]);

  const statusChartData = useMemo(() => ({
    labels: ['Pending', 'In progress', 'Completed', 'Overdue'],
    datasets: [
      {
        label: 'Tasks',
        data: [stats?.pending ?? 0, stats?.in_progress ?? 0, stats?.completed ?? 0, stats?.overdue ?? 0],
        backgroundColor: chartPalette.slice(0, 4),
        borderRadius: 14,
        borderSkipped: false,
      },
    ],
  }), [stats]);

  const priorityChartData = useMemo(() => ({
    labels: ['Low', 'Medium', 'High', 'Urgent'],
    datasets: [
      {
        label: 'Priority mix',
        data: [priorityCounts.low, priorityCounts.medium, priorityCounts.high, priorityCounts.urgent],
        backgroundColor: chartPalette.slice(0, 4),
        borderWidth: 0,
        hoverOffset: 6,
      },
    ],
  }), [priorityCounts]);

  const deadlineChartData = useMemo(() => ({
    labels: ['Overdue', 'Today', 'Next 3 days', 'Later', 'No deadline'],
    datasets: [
      {
        label: 'Task count',
        data: [
          deadlineBuckets.overdue,
          deadlineBuckets.today,
          deadlineBuckets.next3Days,
          deadlineBuckets.later,
          deadlineBuckets.noDeadline,
        ],
        backgroundColor: chartPalette,
        borderRadius: 14,
        borderSkipped: false,
      },
    ],
  }), [deadlineBuckets]);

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
        ticks: { color: '#8b96ab' },
      },
      y: {
        beginAtZero: true,
        ticks: { color: '#8b96ab', precision: 0 },
        grid: { color: 'rgba(148, 163, 184, 0.12)' },
      },
    },
  }), []);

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
          color: '#8b96ab',
          boxWidth: 10,
          padding: 16,
        },
      },
      tooltip: { enabled: true },
    },
  }), []);

  if (!activeWorkspace) {
    return (
      <AppShell
        title="Dashboard"
        subtitle="Select a workspace to see overview metrics, recent tasks and collaboration activity."
        helpText="This overview brings together recent tasks, urgent work, unread notifications and the current workspace team."
      >
        <EmptyState
          icon="◌"
          eyebrow="No workspace selected"
          title="Pick a workspace first"
          description="Dashboard data is scoped to the currently active workspace."
          action={<AppButton to={ROUTES.workspaces}>Open workspace hub</AppButton>}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Dashboard"
      subtitle="A quick operational snapshot of delivery, workload and team signals."
      helpText="Use Dashboard for the fast read: current delivery health, the active task queue, and the signals that may need attention right now."
      actions={
        <OverflowMenu
          title="Dashboard actions"
          description="Keep the header quiet while still exposing operational shortcuts when needed."
          items={[
            {
              label: 'Open tasks',
              description: 'Move into the operational task queue for day-to-day execution.',
              to: ROUTES.tasks,
              onSelect: () => navigate(ROUTES.tasks),
            },
            {
              label: 'Create task',
              description: 'Jump straight into the full task creation form.',
              onSelect: () => navigate(`${ROUTES.tasks}?create=1`),
            },
            {
              label: 'View analytics',
              description: 'Open the deeper analytics workspace for charts and delivery breakdowns.',
              onSelect: () => navigate(ROUTES.analytics),
            },
            {
              label: 'Workspace settings',
              description: 'Open workspace settings and access tools from the workspace hub.',
              onSelect: () => navigate(ROUTES.workspaces),
            },
          ]}
        />
      }
    >
      <ActionLauncher
        appearance="create"
        variant="floating"
        buttonLabel="Create task"
        onClick={() => navigate(`${ROUTES.tasks}?create=1`)}
      />

      {message ? (
        <div className="ui-alert ui-alert-error">
          <span className="ui-status-dot danger" aria-hidden="true" />
          <div>
            <strong>Dashboard unavailable</strong>
            <p>{message}</p>
          </div>
        </div>
      ) : null}

      {loading ? (
        <>
          <div className="dashboard-highlight-grid">
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
          </div>
          <SkeletonCard lines={3} />
          <div className="dashboard-chart-grid">
            <SkeletonCard lines={5} />
            <SkeletonCard lines={5} />
            <SkeletonCard lines={5} />
          </div>
          <div className="dashboard-main-grid">
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
            <SkeletonCard lines={5} />
          </div>
        </>
      ) : (
        <>
          <section className="dashboard-highlight-grid" aria-label="Dashboard summary">
            {dashboardHighlights.map((item) => (
              <SurfaceCard key={item.label} className="dashboard-highlight-card">
                <div className="dashboard-highlight-label">{item.label}</div>
                <div className="dashboard-highlight-value">{item.value}</div>
                <div className="dashboard-highlight-meta">
                  <StatusBadge tone={item.tone}>{item.tone === 'neutral' ? 'Stable' : item.tone}</StatusBadge>
                  <span>{item.meta}</span>
                </div>
              </SurfaceCard>
            ))}
          </section>

          <section className={`ui-alert dashboard-focus-alert dashboard-focus-alert-${priorityFocus.tone}`}>
            <span className="ui-status-dot" aria-hidden="true" />
            <div>
              <strong>{priorityFocus.title}</strong>
              <p>{priorityFocus.description}</p>
            </div>
          </section>

          <section className="dashboard-chart-grid">
            <ChartShell
              title="Delivery status"
              helpText="Workspace task totals grouped by pending, in progress, completed and overdue."
              footer={
                <>
                  <StatusBadge tone="success">{completionRate}% complete</StatusBadge>
                  <span>{stats?.total ?? 0} total task(s)</span>
                </>
              }
            >
              <Bar data={statusChartData} options={barChartOptions} />
            </ChartShell>

            <ChartShell
              title="Priority mix"
              helpText="Current task urgency split based on low, medium, high and urgent priorities."
              footer={
                <>
                  <StatusBadge tone={priorityCounts.urgent ? 'warning' : 'neutral'}>{priorityCounts.urgent} urgent</StatusBadge>
                  <span>{emergencyCount} marked emergency</span>
                </>
              }
            >
              <Doughnut data={priorityChartData} options={doughnutOptions} />
            </ChartShell>

            <ChartShell
              title="Deadline pressure"
              helpText="Deadline windows help spot overdue work, work due today, short-term delivery pressure and tasks without a deadline."
              footer={
                <>
                  <StatusBadge tone={supportCount ? 'warning' : 'neutral'}>{supportCount} support request(s)</StatusBadge>
                  <span>{unreadSignals} unread signal(s)</span>
                </>
              }
            >
              <Bar data={deadlineChartData} options={barChartOptions} />
            </ChartShell>
          </section>

          <section className="dashboard-main-grid">
            <SurfaceCard
              title={<TitleWithHelp title="Task queue" helpText="A quick operational list of the current queue. Urgent work stays at the top, while ownership and due dates remain visible inline. Use this list to decide what the team should act on next before opening the full task workspace." />}
              actions={<AppButton to={ROUTES.tasks} variant="secondary">Manage queue</AppButton>}
              className="dashboard-span-2"
            >
              <div className="dashboard-task-list">
                {tasks.length ? (
                  tasks.map((task) => (
                    <article className="dashboard-task-row" key={task.id}>
                      <div className="dashboard-task-main">
                        <div className="dashboard-task-title-row">
                          <strong>{task.title}</strong>
                          {task.is_emergency ? <StatusBadge tone="warning">Emergency</StatusBadge> : null}
                          <StatusBadge tone={statusTone(task.status)}>{statusLabel(task.status)}</StatusBadge>
                          <StatusBadge tone={task.priority === 'urgent' ? 'warning' : task.priority === 'high' ? 'info' : 'neutral'}>
                            {priorityLabel(task.priority)}
                          </StatusBadge>
                        </div>
                        <p>{task.description || 'No description added yet.'}</p>
                        <div className="dashboard-task-meta">
                          <span>Due: {formatTaskDeadline(task)}</span>
                          <span>Assigner: {task.created_by_user?.name || 'Unknown'}</span>
                          <span>Assignee: {task.assignee?.name || 'Unassigned'}</span>
                          {task.support_requested_from ? <span>Support: {task.support_requested_from.name}</span> : null}
                        </div>
                      </div>
                      <div className="dashboard-task-side">
                        <small>{formatRelativeTime(task.created_at)}</small>
                      </div>
                    </article>
                  ))
                ) : (
                  <EmptyState
                    icon="✓"
                    eyebrow="No tasks yet"
                    title="Create the first task"
                    description="Once work is created, this queue becomes the fastest way to scan what needs attention."
                    action={<AppButton to={ROUTES.tasks}>Open tasks</AppButton>}
                  />
                )}
              </div>
            </SurfaceCard>

            <SurfaceCard
              title={<TitleWithHelp title="Signals" helpText="A compact summary of the alerts, messages and workload counts that can change what the team should do next. This block is intentionally compact so triage stays fast." />}
            >
              <div className="dashboard-signal-stack">
                <div className="dashboard-signal-row">
                  <div>
                    <TitleWithHelp
                      title="Unread notifications"
                      helpText="Deadline alerts, collaboration requests and other unread items that still need attention."
                      className="dashboard-row-title"
                    />
                  </div>
                  <StatusBadge tone={unreadCount ? 'warning' : 'neutral'}>{unreadCount}</StatusBadge>
                </div>
                <div className="dashboard-signal-row">
                  <div>
                    <TitleWithHelp
                      title="Unread messages"
                      helpText="Unread direct conversations that may contain blockers, clarifications or handoff updates."
                      className="dashboard-row-title"
                    />
                  </div>
                  <StatusBadge tone={totalUnreadMessages ? 'info' : 'neutral'}>{totalUnreadMessages}</StatusBadge>
                </div>
                <div className="dashboard-signal-row">
                  <div>
                    <TitleWithHelp
                      title="Support requests"
                      helpText="Tasks where another teammate has been asked to help or unblock delivery."
                      className="dashboard-row-title"
                    />
                  </div>
                  <StatusBadge tone={supportCount ? 'warning' : 'neutral'}>{supportCount}</StatusBadge>
                </div>
                <div className="dashboard-signal-row">
                  <div>
                    <TitleWithHelp
                      title="My tasks in progress"
                      helpText="Personal delivery focus for the current workspace based on tasks already assigned to you."
                      className="dashboard-row-title"
                    />
                  </div>
                  <StatusBadge tone={myStats?.in_progress ? 'warning' : 'neutral'}>{myStats?.in_progress ?? 0}</StatusBadge>
                </div>
              </div>
            </SurfaceCard>

          </section>
        </>
      )}
    </AppShell>
  );
}
