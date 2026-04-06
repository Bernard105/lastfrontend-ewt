import React from 'react';

export default function SurfaceCard({
  as: Component = 'section',
  title,
  subtitle = '',
  eyebrow = '',
  actions = null,
  children,
  className = '',
}) {
  return (
    <Component className={`ui-surface-card ui-animate-in ${className}`.trim()}>
      {(eyebrow || title || actions || subtitle) ? (
        <div className="ui-card-header">
          <div>
            {eyebrow ? <span className="ui-eyebrow">{eyebrow}</span> : null}
            {title ? <h2>{title}</h2> : null}
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          {actions ? <div className="ui-card-actions">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </Component>
  );
}
