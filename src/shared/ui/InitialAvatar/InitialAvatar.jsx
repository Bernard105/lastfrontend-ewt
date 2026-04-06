import React from 'react';
import { classNames, getInitials } from '../../lib/formatters';

export default function InitialAvatar({
  name,
  email,
  src = '',
  size = 'md',
  className = '',
  online = false,
}) {
  const initials = getInitials(name || email || 'U');

  return (
    <span
      className={classNames('ui-avatar', `is-${size}`, src && 'has-image', online && 'is-online', className)}
      aria-hidden="true"
    >
      {src ? <img src={src} alt="" className="ui-avatar-image" /> : initials}
      {online ? <span className="ui-avatar-presence" /> : null}
    </span>
  );
}
