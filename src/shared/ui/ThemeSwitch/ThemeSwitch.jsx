import React from 'react';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { classNames } from '../../lib/formatters';

export default function ThemeSwitch({
  label = 'Light/Dark',
  className = '',
  variant = 'default',
}) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      className={classNames('theme-switch', variant === 'compact' && 'is-compact', className)}
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      aria-pressed={isDark}
    >
      <span className="theme-switch-label">{label}</span>
      <span className={classNames('theme-switch-track', isDark && 'is-on')}>
        <span className="theme-switch-thumb" />
      </span>
    </button>
  );
}
