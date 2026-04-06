import React from 'react';
import { classNames } from '../../lib/formatters';

export default function InlineHelp({
  text,
  className = '',
  inline = false,
}) {
  const safeText = String(text || '').trim();
  if (!safeText) return null;

  return (
    <div className={classNames('ui-help', inline && 'is-inline', className)}>
      <button type="button" className="ui-help-trigger" aria-label="Open help and guidance">
        <span aria-hidden="true">i</span>
      </button>
      <div className="ui-help-popover" role="tooltip">
        <p>{safeText}</p>
      </div>
    </div>
  );
}
