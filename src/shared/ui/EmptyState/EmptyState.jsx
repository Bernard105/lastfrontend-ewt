import React from 'react';

export default function EmptyState({
  icon = '◌',
  eyebrow = 'Nothing here yet',
  title,
  description,
  action = null,
  className = '',
}) {
  return (
    <div className={`ui-empty-state ${className}`.trim()}>
      <div className="ui-empty-icon" aria-hidden="true">{icon}</div>
      <div className="ui-empty-copy">
        <span className="ui-eyebrow">{eyebrow}</span>
        <h3>{title}</h3>
        {description ? <p>{description}</p> : null}
      </div>
      {action ? <div className="ui-empty-action">{action}</div> : null}
    </div>
  );
}
