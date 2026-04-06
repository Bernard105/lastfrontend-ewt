import { createApiPath } from './api/httpClient';

export function classNames(...values) {
  return values.filter(Boolean).join(' ');
}

export function getInitials(nameOrEmail = 'U') {
  const value = String(nameOrEmail || '').trim();
  if (!value) return 'U';

  const parts = value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '');

  if (parts.length) return parts.join('');
  return value.slice(0, 2).toUpperCase();
}

export function maskEmail(value) {
  const email = String(value || '').trim();
  if (!email || !email.includes('@')) return '';

  const [localPart, domainPart] = email.split('@');
  if (!localPart || !domainPart) return email;

  const start = localPart.slice(0, Math.min(2, localPart.length));
  const maskedLocal = `${start}${localPart.length > 2 ? '***' : '*'}`;
  const [domainName, ...rest] = domainPart.split('.');
  const visibleDomain = domainName ? `${domainName.slice(0, Math.min(2, domainName.length))}${domainName.length > 2 ? '***' : '*'}` : '***';
  const suffix = rest.length ? `.${rest.join('.')}` : '';
  return `${maskedLocal}@${visibleDomain}${suffix}`;
}

export function formatPublicUserId(value) {
  const source = String(value || '').trim();
  if (!source) return '';
  return source.startsWith('@') ? source : `@${source}`;
}

export function getSafeSecondaryText(person, fallback = '') {
  const publicId = formatPublicUserId(person?.public_user_id || person?.publicUserId);
  if (publicId) return publicId;

  const emailHint = person?.email_hint || person?.invitee_email_hint || person?.emailHint;
  if (emailHint) return emailHint;

  const email = person?.email;
  if (email) return maskEmail(email);

  return fallback;
}

export function formatWorkspaceRole(role) {
  const normalized = String(role || '').trim().toLowerCase();
  const labels = {
    owner: 'Owner',
    admin: 'Admin',
    member: 'Member',
  };
  return labels[normalized] || normalized || 'Unknown';
}

export function formatDateTime(value, options = {}) {
  if (!value) return 'No deadline';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    ...options,
  }).format(date);
}

export function formatDate(value) {
  if (!value) return 'No date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date);
}

export function formatRelativeTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = date.getTime() - Date.now();
  const diffSeconds = Math.round(diffMs / 1000);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  const intervals = [
    ['year', 60 * 60 * 24 * 365],
    ['month', 60 * 60 * 24 * 30],
    ['week', 60 * 60 * 24 * 7],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60],
    ['second', 1],
  ];

  for (const [unit, seconds] of intervals) {
    if (Math.abs(diffSeconds) >= seconds || unit === 'second') {
      return rtf.format(Math.round(diffSeconds / seconds), unit);
    }
  }

  return '';
}

export function statusLabel(status) {
  const map = {
    pending: 'Pending',
    in_progress: 'In Progress',
    completed: 'Completed',
  };
  return map[status] || status || 'Unknown';
}

export function priorityLabel(priority) {
  const map = {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    urgent: 'Urgent',
  };
  return map[priority] || priority || 'Normal';
}

export function statusTone(status, isEmergency = false) {
  if (isEmergency) return 'danger';
  if (status === 'completed') return 'success';
  if (status === 'in_progress') return 'warning';
  return 'neutral';
}

export function deadlineTone(deadlineIso, isCompleted = false, isEmergency = false) {
  if (isCompleted) return 'success';
  if (!deadlineIso) return 'neutral';

  const dueAt = new Date(deadlineIso);
  if (Number.isNaN(dueAt.getTime())) return isEmergency ? 'danger' : 'neutral';

  const diffMs = dueAt.getTime() - Date.now();
  if (diffMs <= 0) return 'danger';
  if (diffMs <= 1000 * 60 * 60) return 'danger';
  if (diffMs <= 1000 * 60 * 60 * 4) return isEmergency ? 'danger' : 'warning';
  if (diffMs <= 1000 * 60 * 60 * 24) return isEmergency ? 'danger' : 'info';
  return isEmergency ? 'danger' : 'neutral';
}

export function formatTaskDeadline(task) {
  const deadline = task?.due_at || task?.dueAt || task?.due_date || task?.dueDate;
  return deadline ? formatDateTime(deadline) : 'No deadline';
}

export function toDatetimeLocalInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const pad = (number) => String(number).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hour = pad(date.getHours());
  const minute = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function normalizeDatetimeLocalInput(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function formatBytes(bytes = 0) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(size >= 100 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export function resolveApiAssetUrl(path) {
  if (!path) return '';
  return createApiPath(path);
}

export function buildMessagePreview(message) {
  if (!message) return '';
  if (message.type === 'image') return '[Image]';
  if (message.type === 'file') return '[File]';
  return message.content || '';
}

export function createWebSocketUrl(ticket, apiBaseUrl = '') {
  const fallbackOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const base = apiBaseUrl || fallbackOrigin;
  const url = new URL(base.endsWith('/') ? base : `${base}/`);
  url.pathname = '/ws';
  url.searchParams.set('ticket', ticket);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return url.toString();
}
