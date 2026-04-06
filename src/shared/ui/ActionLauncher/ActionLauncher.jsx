import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { classNames } from '../../lib/formatters';
import ModalFrame from '../ModalFrame/ModalFrame';
import StatusBadge from '../StatusBadge/StatusBadge';
import moreOptionsIcon from '../../../assets/icons/more-options-circle.png';
import './ActionLauncher.css';

export default function ActionLauncher({
  items = [],
  title = 'Quick actions',
  description = 'Choose the next action from one compact launcher instead of spreading buttons across the page header.',
  buttonLabel = 'Open quick actions',
  className = '',
  buttonClassName = '',
  appearance = 'launcher',
  variant = 'inline',
  onClick,
  to,
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const visibleItems = useMemo(() => (items || []).filter(Boolean), [items]);
  const isDirectAction = Boolean(onClick || to);

  const handleDirectAction = () => {
    onClick?.();
    if (to) {
      navigate(to);
    }
  };

  const handleTrigger = () => {
    if (isDirectAction) {
      handleDirectAction();
      return;
    }
    setOpen(true);
  };

  const handleSelect = (item) => {
    if (!item || item.disabled) return;
    setOpen(false);
    item.onSelect?.();
    if (item.to) {
      navigate(item.to);
    }
  };

  return (
    <>
      <button
        type="button"
        className={classNames(
          'ui-action-launcher-btn',
          appearance === 'create' && 'is-create',
          variant === 'floating' && 'is-floating',
          className,
          buttonClassName,
        )}
        onClick={handleTrigger}
        aria-label={buttonLabel}
        aria-haspopup={isDirectAction ? undefined : 'dialog'}
        aria-expanded={isDirectAction ? undefined : open}
      >
        {appearance === 'create' ? (
          <span className="ui-action-launcher-plus" aria-hidden="true">+</span>
        ) : (
          <span className="ui-action-launcher-btn-frame" aria-hidden="true">
            <img src={moreOptionsIcon} alt="" className="ui-action-launcher-btn-icon" />
          </span>
        )}
      </button>

      {!isDirectAction ? (
        <ModalFrame
          open={open}
          onClose={() => setOpen(false)}
          title={title}
          description={description}
          size="sm"
          variant="drawer"
          bodyClassName="ui-action-launcher-body"
        >
          <div className="ui-action-launcher-list">
            {visibleItems.map((item) => (
              <button
                key={item.label}
                type="button"
                className={`ui-action-launcher-item ${item.danger ? 'is-danger' : ''}`.trim()}
                onClick={() => handleSelect(item)}
                disabled={item.disabled}
              >
                <div className="ui-action-launcher-copy">
                  <div className="ui-action-launcher-copy-top">
                    <strong>{item.label}</strong>
                    {item.badge ? <StatusBadge tone={item.badgeTone || 'neutral'}>{item.badge}</StatusBadge> : null}
                  </div>
                  {item.description ? <small>{item.description}</small> : null}
                </div>
              </button>
            ))}
          </div>
        </ModalFrame>
      ) : null}
    </>
  );
}
