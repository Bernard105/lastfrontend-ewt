import React, { useMemo } from 'react';
import { classNames, toDatetimeLocalInput } from '../../lib/formatters';

function parseDate(value) {
  if (!value) return null;
  const normalized = String(value).trim().replace(' ', 'T');
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

function pad(number) {
  return String(number).padStart(2, '0');
}

function toLocalPickerValue(value) {
  const direct = toDatetimeLocalInput(value);
  if (direct) return direct;
  const date = parseDate(value);
  if (!date) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromPickerValue(value) {
  if (!value) return '';
  return `${value}:00`;
}

function buildPreset(days) {
  const next = new Date();
  next.setSeconds(0, 0);
  next.setDate(next.getDate() + days);
  if (next.getMinutes() % 5 !== 0) {
    next.setMinutes(next.getMinutes() + (5 - (next.getMinutes() % 5)));
  }
  return fromPickerValue(toLocalPickerValue(next.toISOString()));
}

export default function HybridDeadlinePicker({
  formState,
  onPickerChange,
  onManualInput,
  onManualBlur,
}) {
  const pickerValue = useMemo(() => toLocalPickerValue(formState.due_at), [formState.due_at]);
  const summary = useMemo(() => {
    const parsed = parseDate(formState.due_at);
    if (!parsed) return 'Set deadline';
    return new Intl.DateTimeFormat('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(parsed);
  }, [formState.due_at]);

  return (
    <div className="tm-deadline-picker tm-deadline-picker-native">
      <span>Deadline</span>

      <div className={classNames('tm-deadline-trigger', formState.deadline_error && 'has-error')}>
        <div className="tm-deadline-trigger-copy">
          <strong>{summary}</strong>
          <small>{formState.due_at ? 'Pick a date and time directly, or fine-tune it below.' : 'Choose a date and time, then adjust naturally if needed.'}</small>
        </div>
      </div>

      <div className="tm-deadline-native-grid">
        <label className="tm-deadline-native-field">
          <span>Date &amp; time</span>
          <input
            type="datetime-local"
            step="60"
            value={pickerValue}
            onChange={(event) => onPickerChange(fromPickerValue(event.target.value))}
          />
        </label>

        <div className="tm-deadline-presets tm-deadline-presets-inline">
          <button type="button" onClick={() => onPickerChange(buildPreset(0))}>Today</button>
          <button type="button" onClick={() => onPickerChange(buildPreset(1))}>Tomorrow</button>
          <button type="button" onClick={() => onPickerChange(buildPreset(7))}>Next week</button>
          <button type="button" className="tm-deadline-clear" onClick={() => { onPickerChange(''); onManualInput(''); }}>
            Clear
          </button>
        </div>
      </div>

      <label className="tm-deadline-text-input">
        <span>Type naturally</span>
        <input
          value={formState.due_at_manual}
          onChange={(event) => onManualInput(event.target.value)}
          onBlur={(event) => onManualBlur(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onManualBlur(event.currentTarget.value);
            }
          }}
          placeholder="next monday · 30/12 14:30 · in 3 days"
        />
      </label>

      <small className={formState.deadline_error ? 'tm-deadline-error' : 'tm-deadline-note'}>
        {formState.deadline_error || 'You can pick the exact date and time directly, or type a simple phrase such as next monday.'}
      </small>
    </div>
  );
}
