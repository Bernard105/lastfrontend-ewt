import React from 'react';

export function SkeletonBlock({ className = '', style = {} }) {
  return <span className={`ui-skeleton ${className}`.trim()} style={style} aria-hidden="true" />;
}

export function SkeletonCard({ lines = 3, compact = false }) {
  return (
    <div className={`ui-surface-card ui-skeleton-card ${compact ? 'compact' : ''}`.trim()} aria-hidden="true">
      <SkeletonBlock className="ui-skeleton-line heading" />
      {Array.from({ length: lines }).map((_, index) => (
        <SkeletonBlock key={index} className={`ui-skeleton-line ${index === lines - 1 ? 'short' : ''}`} />
      ))}
    </div>
  );
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div className="ui-skeleton-rows" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="ui-skeleton-row">
          <SkeletonBlock className="ui-skeleton-line heading" />
          <SkeletonBlock className="ui-skeleton-line" />
        </div>
      ))}
    </div>
  );
}
