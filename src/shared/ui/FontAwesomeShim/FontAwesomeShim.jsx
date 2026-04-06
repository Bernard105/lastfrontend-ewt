import React from 'react';

const ellipsisIcon = {
  iconName: 'ellipsis',
  icon: [448, 512, [], 'f141', 'M120 256a56 56 0 1 0-112 0 56 56 0 1 0 112 0zm160 56a56 56 0 1 0 0-112 56 56 0 1 0 0 112zm168-56a56 56 0 1 0-112 0 56 56 0 1 0 112 0z'],
};

export const byPrefixAndName = {
  fas: {
    ellipsis: ellipsisIcon,
  },
};

export function FontAwesomeIcon({ icon, className = '', title = '', ...rest }) {
  const normalized = Array.isArray(icon?.icon) ? icon.icon : null;

  if (!normalized) {
    return null;
  }

  const [width, height, , , pathData] = normalized;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
      focusable="false"
      className={className}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <path fill="currentColor" d={pathData} />
    </svg>
  );
}
