import React from 'react';

export default function StatusBadge({ children, tone = 'neutral', className = '' }) {
  return <span className={`ui-badge ui-badge-${tone} ${className}`.trim()}>{children}</span>;
}
