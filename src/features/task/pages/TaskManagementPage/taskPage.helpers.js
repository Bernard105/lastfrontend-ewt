import {
  deadlineTone,
  normalizeDatetimeLocalInput,
  priorityLabel,
  statusLabel,
  statusTone,
  toDatetimeLocalInput,
} from '../../../../shared/lib/formatters';


export const EMPTY_FORM = {
  title: '',
  description: '',
  due_at: '',
  due_at_manual: '',
  deadline_error: '',
  priority: 'medium',
  status: 'pending',
  assignee_id: '',
  support_requested_from: '',
  story_points: '',
  is_emergency: false,
};

const WEEKDAY_INDEX = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

function pad(number) {
  return String(number).padStart(2, '0');
}

function parseLocalDateTime(value) {
  if (!value) return null;

  const directMatch = String(value).trim().match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (directMatch) {
    const [, year, month, day, hour, minute, second = '00'] = directMatch;
    const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toLocalDateTimeValue(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function isSameCalendarDate(left, right) {
  return left.getFullYear() === right.getFullYear()
    && left.getMonth() === right.getMonth()
    && left.getDate() === right.getDate();
}

function roundForwardToNextHalfHour(base = new Date()) {
  const rounded = new Date(base);
  rounded.setSeconds(0, 0);
  const minutes = rounded.getMinutes();
  const increment = minutes % 30 === 0 ? 30 : 30 - (minutes % 30);
  rounded.setMinutes(minutes + increment);
  return rounded;
}

function getPreferredTime(currentDueAt = '') {
  const current = parseLocalDateTime(currentDueAt);
  if (current) {
    return {
      hours: current.getHours(),
      minutes: current.getMinutes(),
      seconds: current.getSeconds(),
    };
  }

  return { hours: 9, minutes: 0, seconds: 0 };
}

function createValidatedDate(year, month, day, hour, minute, second) {
  const date = new Date(year, month - 1, day, hour, minute, second, 0);
  const isValid = date.getFullYear() === year
    && date.getMonth() === month - 1
    && date.getDate() === day
    && date.getHours() === hour
    && date.getMinutes() === minute
    && date.getSeconds() === second;

  return isValid ? date : null;
}

function applySafeSameDayTime(date) {
  if (!isSameCalendarDate(date, new Date())) return date;

  const rounded = roundForwardToNextHalfHour();
  if (date <= rounded) {
    const next = new Date(date);
    next.setHours(rounded.getHours(), rounded.getMinutes(), 0, 0);
    return next;
  }

  return date;
}

function formatManualDeadlineValue(value) {
  if (!value) return '';

  const localValue = String(value).trim();
  const directMatch = localValue.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::\d{2})?$/);
  if (directMatch) {
    return `${directMatch[1]} ${directMatch[2]}`;
  }

  const normalized = toDatetimeLocalInput(value);
  return normalized ? normalized.replace('T', ' ') : localValue;
}

function parseManualDeadlineInput(value, currentDueAt = '') {
  const trimmed = String(value || '').trim();
  if (!trimmed) return { localValue: '', displayValue: '', error: '' };

  const normalized = trimmed.toLowerCase().replace(/\s+/g, ' ');
  const preferredTime = getPreferredTime(currentDueAt);

  const buildResult = (date) => {
    if (!date || Number.isNaN(date.getTime())) {
      return {
        localValue: '',
        displayValue: trimmed,
        error: 'Deadline is not a valid date/time',
      };
    }

    const safeDate = applySafeSameDayTime(date);
    const localValue = toLocalDateTimeValue(safeDate);
    return {
      localValue,
      displayValue: formatManualDeadlineValue(localValue),
      error: '',
    };
  };

  const directMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (directMatch) {
    const [, year, month, day, hour = String(preferredTime.hours).padStart(2, '0'), minute = String(preferredTime.minutes).padStart(2, '0'), second = String(preferredTime.seconds).padStart(2, '0')] = directMatch;
    return buildResult(createValidatedDate(Number(year), Number(month), Number(day), Number(hour), Number(minute), Number(second)));
  }

  const shortDateMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?$/);
  if (shortDateMatch) {
    const [, dayRaw, monthRaw, hourRaw, minuteRaw] = shortDateMatch;
    const now = new Date();
    const day = Number(dayRaw);
    const month = Number(monthRaw);
    const hour = hourRaw ? Number(hourRaw) : preferredTime.hours;
    const minute = minuteRaw ? Number(minuteRaw) : preferredTime.minutes;
    const second = preferredTime.seconds;

    let year = now.getFullYear();
    let date = createValidatedDate(year, month, day, hour, minute, second);
    if (!date) {
      return {
        localValue: '',
        displayValue: trimmed,
        error: 'Use a real day/month value such as 30/12 or 30/12 14:30',
      };
    }

    if (date < now && !isSameCalendarDate(date, now)) {
      year += 1;
      date = createValidatedDate(year, month, day, hour, minute, second);
    }

    return buildResult(date);
  }

  const inDaysMatch = normalized.match(/^in\s+(\d+)\s+days?$/);
  if (inDaysMatch) {
    const days = Number(inDaysMatch[1]);
    const base = new Date();
    const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days, preferredTime.hours, preferredTime.minutes, preferredTime.seconds, 0);
    return buildResult(date);
  }

  const nextWeekdayMatch = normalized.match(/^next\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/);
  if (nextWeekdayMatch) {
    const today = new Date();
    const targetIndex = WEEKDAY_INDEX[nextWeekdayMatch[1]];
    let diff = (targetIndex - today.getDay() + 7) % 7;
    if (diff === 0) diff = 7;
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + diff, preferredTime.hours, preferredTime.minutes, preferredTime.seconds, 0);
    return buildResult(date);
  }

  if (normalized === 'today' || normalized === 'tomorrow' || normalized === 'next week' || normalized === 'this weekend') {
    const base = new Date();
    let date = new Date(base.getFullYear(), base.getMonth(), base.getDate(), preferredTime.hours, preferredTime.minutes, preferredTime.seconds, 0);
    if (normalized === 'tomorrow') date.setDate(date.getDate() + 1);
    if (normalized === 'next week') date.setDate(date.getDate() + 7);
    if (normalized === 'this weekend') {
      const offset = (6 - base.getDay() + 7) % 7;
      date.setDate(date.getDate() + offset);
    }
    return buildResult(date);
  }

  return {
    localValue: '',
    displayValue: trimmed,
    error: 'Try next monday, 30/12, in 3 days, or YYYY-MM-DD HH:mm',
  };
}

export function getPriorityTone(priority) {
  if (priority === 'urgent') return 'danger';
  if (priority === 'high') return 'warning';
  if (priority === 'medium') return 'info';
  return 'neutral';
}

export function getDeadlineBadge(task) {
  const tone = deadlineTone(task?.due_at || task?.due_date, task?.status === 'completed', task?.is_emergency);
  if (task?.status === 'completed') return { tone: 'success', label: 'Completed' };
  if (!task?.due_at && !task?.due_date) return { tone: 'neutral', label: 'No deadline' };
  if (tone === 'danger') return { tone, label: 'Due soon' };
  if (tone === 'warning') return { tone, label: 'Today' };
  return { tone, label: 'Scheduled' };
}

export function createDeadlineStateFromPicker(value) {
  return {
    due_at: value,
    due_at_manual: formatManualDeadlineValue(value),
    deadline_error: '',
  };
}

export function resolveManualDeadlineState(value, currentDueAt = '') {
  const parsed = parseManualDeadlineInput(value, currentDueAt);
  if (parsed.error) {
    return {
      due_at: currentDueAt,
      due_at_manual: value,
      deadline_error: parsed.error,
    };
  }

  return {
    due_at: parsed.localValue,
    due_at_manual: parsed.displayValue,
    deadline_error: '',
  };
}

export function prepareFormWithDeadline(form) {
  if (!form.due_at_manual && !form.due_at) {
    return {
      ...form,
      due_at: '',
      due_at_manual: '',
      deadline_error: '',
    };
  }

  if (!form.due_at_manual && form.due_at) {
    return {
      ...form,
      ...createDeadlineStateFromPicker(form.due_at),
    };
  }

  return {
    ...form,
    ...resolveManualDeadlineState(form.due_at_manual, form.due_at),
  };
}

export function taskToForm(task) {
  const dueAt = task?.due_at ? toDatetimeLocalInput(task.due_at) : (task?.due_date ? `${task.due_date}T23:59:00` : '');

  return {
    title: task?.title || '',
    description: task?.description || '',
    due_at: dueAt,
    due_at_manual: formatManualDeadlineValue(dueAt),
    deadline_error: '',
    priority: task?.priority || 'medium',
    status: task?.status || 'pending',
    assignee_id: task?.assignee?.id ? String(task.assignee.id) : '',
    support_requested_from: task?.support_requested_from?.id ? String(task.support_requested_from.id) : '',
    story_points: task?.story_points ?? '',
    is_emergency: Boolean(task?.is_emergency),
  };
}

export function buildTaskPayload(form) {
  return {
    title: form.title.trim(),
    description: form.description.trim() || null,
    due_at: form.due_at ? normalizeDatetimeLocalInput(form.due_at) : '',
    due_date: null,
    assignee_id: form.assignee_id ? Number(form.assignee_id) : 0,
    support_requested_from: form.support_requested_from ? Number(form.support_requested_from) : 0,
    story_points: form.story_points !== '' ? Number(form.story_points) : null,
    priority: form.priority,
    status: form.status,
    is_emergency: Boolean(form.is_emergency),
  };
}
