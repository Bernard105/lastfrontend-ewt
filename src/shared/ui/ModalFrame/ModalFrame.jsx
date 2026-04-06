import React, { useEffect } from 'react';
import { classNames } from '../../lib/formatters';

export default function ModalFrame({
  open,
  onClose,
  title,
  description = '',
  children,
  footer = null,
  className = '',
  size = 'md',
  variant = 'center',
  bodyClassName = '',
  closeLabel = 'Close dialog',
}) {
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="ui-modal-backdrop" role="presentation" onMouseDown={() => onClose?.()}>
      <div
        className={classNames(
          'ui-modal-frame',
          `is-${size}`,
          variant === 'drawer' && 'is-drawer',
          className,
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'ui-modal-frame-title' : undefined}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {(title || description || onClose) ? (
          <div className="ui-modal-frame-header">
            <div className="ui-modal-frame-copy">
              {title ? <h2 id="ui-modal-frame-title">{title}</h2> : null}
              {description ? <p>{description}</p> : null}
            </div>
            {onClose ? (
              <button
                type="button"
                className="ui-close-button ui-close-button-absolute ui-modal-frame-close"
                onClick={() => onClose()}
                aria-label={closeLabel}
              >
                ×
              </button>
            ) : null}
          </div>
        ) : null}

        <div className={classNames('ui-modal-frame-body', bodyClassName)}>{children}</div>

        {footer ? <div className="ui-modal-frame-footer">{footer}</div> : null}
      </div>
    </div>
  );
}
