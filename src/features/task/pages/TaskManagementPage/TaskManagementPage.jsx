import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppShell from '../../../../shared/ui/AppShell/AppShell';
import SurfaceCard from '../../../../shared/ui/SurfaceCard/SurfaceCard';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import { SkeletonRows } from '../../../../shared/ui/Skeleton/Skeleton';
import AppButton from '../../../../shared/ui/AppButton/AppButton';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import InitialAvatar from '../../../../shared/ui/InitialAvatar/InitialAvatar';
import TitleWithHelp from '../../../../shared/ui/TitleWithHelp/TitleWithHelp';
import ModalFrame from '../../../../shared/ui/ModalFrame/ModalFrame';
import HybridDeadlinePicker from '../../../../shared/ui/HybridDeadlinePicker/HybridDeadlinePicker';
import ActionLauncher from '../../../../shared/ui/ActionLauncher/ActionLauncher';
import OverflowMenu from '../../../../shared/ui/OverflowMenu/OverflowMenu';
import { useWorkspace } from '../../../../app/providers/WorkspaceProvider';
import { useLanguage } from '../../../../app/providers/LanguageProvider';
import { useRealtime } from '../../../../app/providers/RealtimeProvider';
import { useConfirmDialog } from '../../../../shared/ui/ConfirmDialogProvider/ConfirmDialogProvider';
import { useToast } from '../../../../shared/ui/ToastProvider/ToastProvider';
import { taskService, uploadService, workspaceService } from '../../../../shared/lib/services';
import {
  formatDateTime,
  formatTaskDeadline,
  priorityLabel,
  statusLabel,
  statusTone,
} from '../../../../shared/lib/formatters';
import {
  EMPTY_FORM,
  buildTaskPayload,
  createDeadlineStateFromPicker,
  getDeadlineBadge,
  getPriorityTone,
  prepareFormWithDeadline,
  resolveManualDeadlineState,
  taskToForm,
} from './taskPage.helpers.js';
import TaskRow from './components/TaskRow/TaskRow';
import AttachmentCard from './components/AttachmentCard/AttachmentCard';
import ActivityItem from './components/ActivityItem/ActivityItem';
import './TaskManagementPage.css';

export default function TaskManagementPage() {
  const { activeWorkspace, activeWorkspaceId } = useWorkspace();
  const { t } = useLanguage();
  const { taskVersion } = useRealtime();
  const { showToast } = useToast();
  const { confirm } = useConfirmDialog();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [detailForm, setDetailForm] = useState(null);
  const [filters, setFilters] = useState({ search: '', status: '', priority: '' });
  const [form, setForm] = useState(EMPTY_FORM);
  const [votePoints, setVotePoints] = useState('');
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [createPanelOpen, setCreatePanelOpen] = useState(false);

  const selectedTaskId = Number(searchParams.get('taskId') || 0) || null;
  const canDeleteTasks = activeWorkspace?.role === 'owner';

  const memberOptions = useMemo(() => members || [], [members]);
  const supportableMembers = useMemo(() => memberOptions, [memberOptions]);

  const syncPickerDeadline = (setter, value) => {
    setter((current) => ({ ...current, ...createDeadlineStateFromPicker(value) }));
  };

  const typeManualDeadline = (setter, value) => {
    setter((current) => ({ ...current, due_at_manual: value, deadline_error: '' }));
  };

  const commitManualDeadline = (setter, value) => {
    setter((current) => ({ ...current, ...resolveManualDeadlineState(value, current.due_at) }));
  };

  const setTaskQuery = (taskId) => {
    const nextParams = new URLSearchParams(searchParams);
    if (taskId) nextParams.set('taskId', String(taskId));
    else nextParams.delete('taskId');
    setSearchParams(nextParams, { replace: true });
  };

  const openCreatePanel = () => {
    setForm(EMPTY_FORM);
    setCreatePanelOpen(true);
  };

  const closeCreatePanel = () => {
    setCreatePanelOpen(false);
  };

  const loadTasks = async () => {
    if (!activeWorkspaceId) {
      setTasks([]);
      setMembers([]);
      return;
    }

    setLoading(true);
    try {
      const params = {
        limit: 60,
        search: filters.search,
        status: filters.status,
        priority: filters.priority,
      };
      const [taskResponse, memberResponse] = await Promise.all([
        taskService.listTasks(activeWorkspaceId, params),
        workspaceService.listMembers(activeWorkspaceId),
      ]);
      setTasks(taskResponse.tasks || []);
      setMembers(memberResponse.members || []);
      setMessage('');
    } catch (error) {
      const nextMessage = error.message || 'Unable to load tasks.';
      setMessage(nextMessage);
      showToast({ tone: 'error', title: 'Task list unavailable', description: nextMessage });
    } finally {
      setLoading(false);
    }
  };

  const loadTaskDetail = async (taskId, silent = false) => {
    if (!taskId) {
      setSelectedTask(null);
      setDetailForm(null);
      return null;
    }

    setDetailLoading(true);
    try {
      const response = await taskService.getTask(taskId);
      setSelectedTask(response);
      setDetailForm(taskToForm(response));
      setVotePoints('');
      setMessage('');
      return response;
    } catch (error) {
      setSelectedTask(null);
      setDetailForm(null);
      if (!silent) {
        const nextMessage = error.message || 'Unable to load task detail.';
        setMessage(nextMessage);
        showToast({ tone: 'error', title: 'Task detail unavailable', description: nextMessage });
      }
      return null;
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    if (!activeWorkspaceId) {
      setTasks([]);
      setMembers([]);
      setSelectedTask(null);
      setDetailForm(null);
      setCreatePanelOpen(false);
      return;
    }
    loadTasks().catch(() => {});
  }, [activeWorkspaceId, filters.status, filters.priority, taskVersion]);

  useEffect(() => {
    if (!activeWorkspaceId) return undefined;
    const timer = window.setTimeout(() => {
      loadTasks().catch(() => {});
    }, 280);
    return () => window.clearTimeout(timer);
  }, [activeWorkspaceId, filters.search]);

  useEffect(() => {
    if (!activeWorkspaceId || !selectedTaskId) {
      setSelectedTask(null);
      setDetailForm(null);
      return;
    }
    loadTaskDetail(selectedTaskId, true).catch(() => {});
  }, [activeWorkspaceId, selectedTaskId]);

  useEffect(() => {
    if (!activeWorkspaceId || !selectedTaskId || !taskVersion) return;
    loadTaskDetail(selectedTaskId, true).catch(() => {});
  }, [activeWorkspaceId, selectedTaskId, taskVersion]);

  useEffect(() => {
    if (!activeWorkspaceId || searchParams.get('create') !== '1') return;

    openCreatePanel();
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('create');
    setSearchParams(nextParams, { replace: true });
  }, [activeWorkspaceId, searchParams, setSearchParams]);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!activeWorkspaceId) return;

    const preparedForm = prepareFormWithDeadline(form);
    setForm(preparedForm);
    if (preparedForm.deadline_error) {
      showToast({ tone: 'error', title: 'Deadline invalid', description: preparedForm.deadline_error });
      return;
    }

    setSaving(true);
    try {
      const createdTask = await taskService.createTask(activeWorkspaceId, buildTaskPayload(preparedForm));
      setForm(EMPTY_FORM);
      setCreatePanelOpen(false);
      setMessage('Task created successfully.');
      showToast({ tone: 'success', title: 'Task created' });
      await loadTasks();
      setTaskQuery(createdTask.id);
      await loadTaskDetail(createdTask.id, true);
    } catch (error) {
      const nextMessage = error.message || 'Unable to create task.';
      setMessage(nextMessage);
      showToast({ tone: 'error', title: 'Task creation failed', description: nextMessage });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    if (!selectedTask?.id || !detailForm) return;

    const preparedForm = prepareFormWithDeadline(detailForm);
    setDetailForm(preparedForm);
    if (preparedForm.deadline_error) {
      showToast({ tone: 'error', title: 'Deadline invalid', description: preparedForm.deadline_error });
      return;
    }

    setSaving(true);
    try {
      await taskService.updateTask(selectedTask.id, buildTaskPayload(preparedForm));
      await loadTasks();
      await loadTaskDetail(selectedTask.id, true);
      setMessage('Task updated successfully.');
      showToast({ tone: 'success', title: 'Task updated' });
    } catch (error) {
      const nextMessage = error.message || 'Unable to update task.';
      setMessage(nextMessage);
      showToast({ tone: 'error', title: 'Task update failed', description: nextMessage });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedTask?.id) return;
    if (!canDeleteTasks) {
      showToast({ tone: 'error', title: 'Owner permission required', description: 'Only workspace owners can delete tasks.' });
      return;
    }

    const confirmed = await confirm({
      title: 'Delete task?',
      description: `This will permanently remove “${selectedTask.title}”.`,
      confirmLabel: 'Delete task',
      tone: 'danger',
    });
    if (!confirmed) return;

    setSaving(true);
    try {
      await taskService.deleteTask(selectedTask.id);
      setTaskQuery(null);
      setSelectedTask(null);
      setDetailForm(null);
      await loadTasks();
      setMessage('Task deleted.');
      showToast({ tone: 'success', title: 'Task deleted' });
    } catch (error) {
      const nextMessage = error.message || 'Unable to delete task.';
      setMessage(nextMessage);
      showToast({ tone: 'error', title: 'Delete failed', description: nextMessage });
    } finally {
      setSaving(false);
    }
  };

  const handleVote = async () => {
    if (!selectedTask?.id || votePoints === '') return;

    setSaving(true);
    try {
      await taskService.voteStoryPoints(selectedTask.id, Number(votePoints));
      setVotePoints('');
      await loadTasks();
      await loadTaskDetail(selectedTask.id, true);
      setMessage('Story point vote submitted.');
      showToast({ tone: 'success', title: 'Vote submitted' });
    } catch (error) {
      const nextMessage = error.message || 'Unable to submit story point vote.';
      setMessage(nextMessage);
      showToast({ tone: 'error', title: 'Vote failed', description: nextMessage });
    } finally {
      setSaving(false);
    }
  };

  const handleUploadProof = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !selectedTask?.id) return;

    setUploading(true);
    try {
      await uploadService.uploadTaskAttachment(selectedTask.id, file);
      await loadTaskDetail(selectedTask.id, true);
      await loadTasks();
      setMessage('Completion proof uploaded.');
      showToast({ tone: 'success', title: 'Attachment uploaded' });
    } catch (error) {
      const nextMessage = error.message || 'Unable to upload attachment.';
      setMessage(nextMessage);
      showToast({ tone: 'error', title: 'Upload failed', description: nextMessage });
    } finally {
      setUploading(false);
    }
  };

  if (!activeWorkspace) {
    return (
      <AppShell
        title="Tasks"
        subtitle="Select a workspace first."
        helpText="Tasks stay scoped to the active workspace so planning, delivery and completion history all stay in one operational stream."
      >
        <EmptyState
          icon="✓"
          eyebrow="No workspace selected"
          title="Pick a workspace to manage tasks"
          description="Task lists, creation, notifications and delivery evidence are all scoped to the active workspace."
        />
      </AppShell>
    );
  }

  const selectedDeadlineBadge = getDeadlineBadge(selectedTask);
  const refreshTaskView = () => {
    loadTasks().catch(() => {});
    if (selectedTaskId) loadTaskDetail(selectedTaskId, true).catch(() => {});
  };

  return (
    <AppShell
      title="Tasks"
      subtitle={`Plan, assign and complete work for ${activeWorkspace.name}.`}
      helpText="Use this space for day-to-day execution: scan the queue, capture new work quickly and open a focused detail view when a task needs deeper editing."
      actions={(
        <div className="tm-page-actions">
          <div className="tm-inline-search" role="search">
            <label className="tm-inline-search-field">
              <span>{t('tasks.taskSearchLabel', 'Task search')}</span>
              <div className="tm-inline-search-input-shell">
                <input
                  value={filters.search}
                  onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
                  placeholder={t('tasks.searchPlaceholder', 'Search by title, description, assigner, assignee or SKU')}
                />
                <OverflowMenu
                  className="tm-inline-search-overflow"
                  buttonClassName="tm-inline-search-overflow-btn"
                  title={t('tasks.taskActions', 'Task actions')}
                  description={t('tasks.taskActionsDescription', 'Refresh the queue or adjust hidden filters without cluttering the page header.')}
                  items={[
                    {
                      label: t('tasks.refreshTaskView', 'Refresh task view'),
                      description: 'Reload the current queue and the selected detail panel.',
                      onSelect: refreshTaskView,
                    },
                    {
                      label: t('tasks.advancedFilters', 'Advanced filters'),
                      description: t('tasks.filterDescription', 'Keep one search bar visible. Status and priority stay inside this compact filter panel.'),
                      content: (
                        <div className="tm-compact-filter-menu">
                          <label>
                            <span>{t('common.allStatus', 'All status')}</span>
                            <select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>
                              <option value="">{t('common.allStatus', 'All status')}</option>
                              <option value="pending">Pending</option>
                              <option value="in_progress">In Progress</option>
                              <option value="completed">Completed</option>
                            </select>
                          </label>
                          <label>
                            <span>{t('common.allPriority', 'All priority')}</span>
                            <select value={filters.priority} onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value }))}>
                              <option value="">{t('common.allPriority', 'All priority')}</option>
                              <option value="low">Low</option>
                              <option value="medium">Medium</option>
                              <option value="high">High</option>
                              <option value="urgent">Urgent</option>
                            </select>
                          </label>
                          <button type="button" className="tm-inline-filter-clear" onClick={() => setFilters({ search: '', status: '', priority: '' })}>
                            {t('tasks.clearFilters', 'Clear filters')}
                          </button>
                        </div>
                      ),
                    },
                  ]}
                />
              </div>
            </label>
          </div>
        </div>
      )}
    >
      {message ? (
        <div className="ui-alert ui-alert-info">
          <span className="ui-status-dot" aria-hidden="true" />
          <div>
            <strong>Task updates</strong>
            <p>{message}</p>
          </div>
        </div>
      ) : null}

      <div className="tm-inline-toolbar-meta">
        <p className="ui-caption">
          {loading ? t('common.loading', 'Loading…') : t('tasks.currentViewCount', '{count} task(s) in this view').replace('{count}', String(tasks.length))}
        </p>
      </div>

      <SurfaceCard
        title={<TitleWithHelp title="Task queue" helpText="The queue keeps the current task list readable at a glance. Emergency work stays pinned, and each row shows owner, assignee, collaboration needs and due date." />}
        className="tm-list-card"
      >
        <div className="tm-list">
          {loading ? (
            <SkeletonRows rows={6} />
          ) : tasks.length ? (
            tasks.map((task) => (
              <TaskRow key={task.id} task={task} active={selectedTaskId === task.id} onSelect={setTaskQuery} />
            ))
          ) : (
            <EmptyState
              icon="✓"
              eyebrow="No tasks found"
              title="No task matches the current filters"
              description="Adjust the filters or create a new task to get started."
            />
          )}
        </div>
      </SurfaceCard>

      <ActionLauncher
        appearance="create"
        variant="floating"
        buttonLabel={t('tasks.createTask', 'Create task')}
        onClick={openCreatePanel}
      />

      <ModalFrame
        open={createPanelOpen}
        onClose={closeCreatePanel}
        title={t('tasks.createTask', 'Create task')}
        description={t('tasks.createTaskDescription', 'Open the full task form directly so title, deadline, assignee, priority and collaboration details are available immediately.')}
        variant="drawer"
        size="xl"
        bodyClassName="tm-modal-scroll"
      >
        <form className="tm-form" onSubmit={handleCreate}>
          <label>
            <span>Title</span>
            <input required value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
          </label>

          <label>
            <span>Description</span>
            <textarea rows={4} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
          </label>

          <div className="tm-form-grid">
            <HybridDeadlinePicker
              formState={form}
              onPickerChange={(value) => syncPickerDeadline(setForm, value)}
              onManualInput={(value) => typeManualDeadline(setForm, value)}
              onManualBlur={(value) => commitManualDeadline(setForm, value)}
            />
            <label>
              <span>Assignee</span>
              <select value={form.assignee_id} onChange={(event) => setForm((current) => ({ ...current, assignee_id: event.target.value }))}>
                <option value="">Unassigned</option>
                {memberOptions.map((member) => (
                  <option key={member.id} value={member.id}>{member.name}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="tm-advanced-section">
            <div className="tm-form-grid">
              <label>
                <span>Support from</span>
                <select value={form.support_requested_from} onChange={(event) => setForm((current) => ({ ...current, support_requested_from: event.target.value }))}>
                  <option value="">No additional support</option>
                  {supportableMembers.map((member) => (
                    <option key={member.id} value={member.id}>{member.name}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Priority</span>
                <select value={form.priority} onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </label>
              <label>
                <span>Status</span>
                <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </label>
              <label>
                <span>Story points</span>
                <input type="number" min="0" value={form.story_points} onChange={(event) => setForm((current) => ({ ...current, story_points: event.target.value }))} />
              </label>
            </div>

            <label className="tm-toggle-row">
              <input
                type="checkbox"
                checked={form.is_emergency}
                onChange={(event) => setForm((current) => ({ ...current, is_emergency: event.target.checked }))}
              />
              <div>
                <strong>Mark as urgent</strong>
                <p>Use this only for work that should stay pinned and trigger higher-visibility reminders.</p>
              </div>
            </label>
          </div>

          <div className="tm-inline-actions tm-panel-actions">
            <AppButton type="button" variant="ghost" onClick={() => setCreatePanelOpen(false)} disabled={saving}>Cancel</AppButton>
            <AppButton type="submit" disabled={saving}>{saving ? 'Creating task…' : 'Create task'}</AppButton>
          </div>
        </form>
      </ModalFrame>

      <ModalFrame
        open={Boolean(selectedTaskId)}
        onClose={() => setTaskQuery(null)}
        title={selectedTask?.title || 'Task details'}
        description={selectedTask ? `Review scope, ownership and delivery evidence for task #${selectedTask.sku}.` : 'Loading task details.'}
        size="xl"
        className="tm-detail-modal"
        bodyClassName="tm-modal-scroll"
      >
        {selectedTaskId && detailLoading ? (
          <div className="tm-modal-detail-grid">
            <SurfaceCard title={<TitleWithHelp title="Selected task" helpText="Loading current task details, edit state and timeline." />}><SkeletonRows rows={5} /></SurfaceCard>
            <SurfaceCard title={<TitleWithHelp title="Proof & files" helpText="Loading attachments for the selected task." />}><SkeletonRows rows={3} /></SurfaceCard>
            <SurfaceCard title={<TitleWithHelp title="Activity log" helpText="Loading recent task activity." />}><SkeletonRows rows={4} /></SurfaceCard>
          </div>
        ) : selectedTask && detailForm ? (
          <div className="tm-modal-detail-grid">
            <SurfaceCard title={<TitleWithHelp title="Task brief" helpText="Keep the task overview readable first, then adjust ownership, timeline and delivery metadata below." />} className="tm-detail-main">
              <div className="tm-detail-summary">
                <div className="tm-detail-summary-main">
                  <div className="tm-detail-badges">
                    {selectedTask.is_emergency ? <StatusBadge tone="danger">Emergency</StatusBadge> : null}
                    <StatusBadge tone={statusTone(selectedTask.status)}>{statusLabel(selectedTask.status)}</StatusBadge>
                    <StatusBadge tone={getPriorityTone(selectedTask.priority)}>{priorityLabel(selectedTask.priority)}</StatusBadge>
                    <StatusBadge tone={selectedDeadlineBadge.tone}>{selectedDeadlineBadge.label}</StatusBadge>
                  </div>
                  <h3>{selectedTask.title}</h3>
                  <p>{selectedTask.description || 'No description yet.'}</p>
                </div>

                <div className="tm-summary-grid">
                  <div className="tm-summary-item">
                    <span>SKU</span>
                    <strong>#{selectedTask.sku}</strong>
                  </div>
                  <div className="tm-summary-item">
                    <span>Deadline</span>
                    <strong>{formatTaskDeadline(selectedTask)}</strong>
                  </div>
                  <div className="tm-summary-item">
                    <span>Assigner</span>
                    <strong>{selectedTask.created_by_user?.name || 'Unknown'}</strong>
                  </div>
                  <div className="tm-summary-item">
                    <span>Assignee</span>
                    <strong>{selectedTask.assignee?.name || 'Unassigned'}</strong>
                  </div>
                  <div className="tm-summary-item">
                    <span>Collaboration</span>
                    <strong>{selectedTask.support_requested_from?.name || 'No additional support'}</strong>
                  </div>
                  <div className="tm-summary-item">
                    <span>Completed at</span>
                    <strong>{selectedTask.completed_at ? formatDateTime(selectedTask.completed_at) : 'Not completed'}</strong>
                  </div>
                </div>
              </div>

              <form className="tm-form" onSubmit={handleUpdate}>
                <label>
                  <span>Title</span>
                  <input value={detailForm.title} onChange={(event) => setDetailForm((current) => ({ ...current, title: event.target.value }))} />
                </label>

                <label>
                  <span>Description</span>
                  <textarea rows={4} value={detailForm.description} onChange={(event) => setDetailForm((current) => ({ ...current, description: event.target.value }))} />
                </label>

                <div className="tm-form-grid">
                  <HybridDeadlinePicker
                    formState={detailForm}
                    onPickerChange={(value) => syncPickerDeadline(setDetailForm, value)}
                    onManualInput={(value) => typeManualDeadline(setDetailForm, value)}
                    onManualBlur={(value) => commitManualDeadline(setDetailForm, value)}
                  />
                  <label>
                    <span>Assignee</span>
                    <select value={detailForm.assignee_id} onChange={(event) => setDetailForm((current) => ({ ...current, assignee_id: event.target.value }))}>
                      <option value="">Unassigned</option>
                      {memberOptions.map((member) => (
                        <option key={member.id} value={member.id}>{member.name}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Support from</span>
                    <select value={detailForm.support_requested_from} onChange={(event) => setDetailForm((current) => ({ ...current, support_requested_from: event.target.value }))}>
                      <option value="">No additional support</option>
                      {supportableMembers.map((member) => (
                        <option key={member.id} value={member.id}>{member.name}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Priority</span>
                    <select value={detailForm.priority} onChange={(event) => setDetailForm((current) => ({ ...current, priority: event.target.value }))}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </label>
                  <label>
                    <span>Status</span>
                    <select value={detailForm.status} onChange={(event) => setDetailForm((current) => ({ ...current, status: event.target.value }))}>
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </label>
                  <label>
                    <span>Locked estimate</span>
                    <input value={selectedTask.story_points ?? ''} readOnly />
                  </label>
                </div>

                <label className="tm-toggle-row is-danger">
                  <input
                    type="checkbox"
                    checked={detailForm.is_emergency}
                    onChange={(event) => setDetailForm((current) => ({ ...current, is_emergency: event.target.checked }))}
                  />
                  <div>
                    <strong>Mark as urgent</strong>
                    <p>Keep this task above routine work when delivery risk is genuinely high.</p>
                  </div>
                </label>

                <div className="tm-vote-box">
                  <div>
                    <strong>Story point voting</strong>
                    <p>
                      Current points: {selectedTask.story_points ?? '—'} · votes: {selectedTask.story_point_vote_count ?? 0}
                      {selectedTask.story_point_vote_average ? ` · avg ${selectedTask.story_point_vote_average}` : ''}
                    </p>
                  </div>
                  <div className="tm-inline-controls">
                    <input type="number" min="0" value={votePoints} onChange={(event) => setVotePoints(event.target.value)} placeholder="0" />
                    <AppButton type="button" variant="ghost" onClick={handleVote} disabled={saving || votePoints === ''}>Vote</AppButton>
                  </div>
                </div>

                <div className="tm-inline-actions">
                  <AppButton type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</AppButton>
                  {canDeleteTasks ? <button type="button" className="tm-danger-btn" onClick={handleDelete} disabled={saving}>Delete task</button> : null}
                </div>
              </form>
            </SurfaceCard>

            <SurfaceCard title={<TitleWithHelp title="Delivery evidence" helpText="Upload screenshots, files or handoff material that confirms the work is complete." />}>
              <div className="tm-proof-uploader">
                <label className="tm-upload-btn">
                  <input type="file" hidden onChange={handleUploadProof} disabled={uploading} />
                  {uploading ? 'Uploading…' : 'Upload evidence'}
                </label>
                <p className="ui-caption">Image previews open directly. Files can be opened or downloaded.</p>
              </div>

              <div className="tm-attachment-list">
                {selectedTask.attachments?.length ? (
                  selectedTask.attachments.map((attachment) => (
                    <AttachmentCard key={attachment.id} attachment={attachment} />
                  ))
                ) : (
                  <EmptyState
                    icon="📎"
                    eyebrow="No evidence yet"
                    title="Add supporting files"
                    description="Files added here stay visible alongside the task history."
                  />
                )}
              </div>
            </SurfaceCard>

            <SurfaceCard title={<TitleWithHelp title="Activity log" helpText="Track the timeline of edits, votes, uploads and other meaningful task changes." />}>
              <div className="tm-activity-list">
                {selectedTask.activities?.length ? (
                  selectedTask.activities.map((activity) => (
                    <ActivityItem key={activity.id} activity={activity} />
                  ))
                ) : (
                  <EmptyState
                    icon="🕘"
                    eyebrow="No activity yet"
                    title="Activity appears as the task evolves"
                    description="Updates, votes, collaboration requests and uploaded evidence will show up here."
                  />
                )}
              </div>
            </SurfaceCard>
          </div>
        ) : (
          <EmptyState
            icon="◌"
            eyebrow="Nothing selected"
            title="Select a task from the list"
            description="Once selected, you can adjust ownership, due dates, estimates, urgency and delivery evidence from one focused view."
          />
        )}
      </ModalFrame>
    </AppShell>
  );
}
