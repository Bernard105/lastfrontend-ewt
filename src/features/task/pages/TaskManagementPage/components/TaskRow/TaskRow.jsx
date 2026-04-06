import React from 'react';
import StatusBadge from '../../../../../../shared/ui/StatusBadge/StatusBadge';
import {
  formatRelativeTime,
  formatTaskDeadline,
  priorityLabel,
  statusLabel,
  statusTone,
} from '../../../../../../shared/lib/formatters';
import { getDeadlineBadge, getPriorityTone } from '../../taskPage.helpers.js';

export default function TaskRow({ task, active, onSelect }) {
  const deadlineBadge = getDeadlineBadge(task);

  return (
    <button type="button" className={`tm-task-row ${active ? 'is-active' : ''}`} onClick={() => onSelect(task.id)}>
      <div className="tm-task-row-main">
        <div className="tm-task-row-header">
          <div className="tm-task-row-copy">
            <strong>{task.title}</strong>
            <p>{task.description || 'No description provided yet.'}</p>
          </div>
          <div className="tm-task-row-badges">
            {task.is_emergency ? <StatusBadge tone="danger">Emergency</StatusBadge> : null}
            <StatusBadge tone={statusTone(task.status)}>{statusLabel(task.status)}</StatusBadge>
            <StatusBadge tone={getPriorityTone(task.priority)}>{priorityLabel(task.priority)}</StatusBadge>
          </div>
        </div>

        <div className="tm-task-row-meta">
          <span>#{task.sku}</span>
          <span>{task.created_by_user?.name ? `Assigner: ${task.created_by_user.name}` : 'Assigner unknown'}</span>
          <span>{task.assignee?.name ? `Assignee: ${task.assignee.name}` : 'Unassigned'}</span>
          <span>Due: {formatTaskDeadline(task)}</span>
          {task.support_requested_from ? <span>Support: {task.support_requested_from.name}</span> : null}
        </div>
      </div>

      <div className="tm-task-row-side">
        <StatusBadge tone={deadlineBadge.tone}>{deadlineBadge.label}</StatusBadge>
        <small>{formatRelativeTime(task.created_at)}</small>
      </div>
    </button>
  );
}
