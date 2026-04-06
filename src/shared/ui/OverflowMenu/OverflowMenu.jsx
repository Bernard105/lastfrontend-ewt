import React, { useMemo, useState } from 'react';
import { classNames } from '../../lib/formatters';
import ModalFrame from '../ModalFrame/ModalFrame';
import { FontAwesomeIcon, byPrefixAndName } from '../FontAwesomeShim/FontAwesomeShim';

export default function OverflowMenu({
  items,
  className = '',
  buttonClassName = '',
  label = 'Open menu',
  title = 'More actions',
  description = 'Choose the next action from a dedicated surface instead of a cramped inline popover.',
}) {
  const [open, setOpen] = useState(false);

  const visibleItems = useMemo(() => (items || []).filter(Boolean), [items]);

  const handleSelect = (item) => {
    if (item?.disabled) return;
    item.onSelect?.();
    if (!item?.content) {
      setOpen(false);
    }
  };

  return (
    <>
      <div className={classNames('ui-overflow-menu', className)}>
        <button
          type="button"
          className={classNames('ui-overflow-trigger', buttonClassName)}
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={label}
        >
          <FontAwesomeIcon icon={byPrefixAndName.fas['ellipsis']} className="ui-overflow-trigger-icon" />
        </button>
      </div>

      <ModalFrame
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={description}
        size="sm"
        variant="drawer"
        bodyClassName="ui-overflow-drawer-body"
      >
        <div className="ui-overflow-drawer-list">
          {visibleItems.map((item) => (
            <div
              key={item.label}
              className={classNames('ui-overflow-item-shell', item.content && 'has-content')}
            >
              <button
                type="button"
                className={classNames('ui-overflow-item', 'ui-overflow-item-drawer', item.danger && 'is-danger')}
                onClick={() => handleSelect(item)}
                disabled={item.disabled}
              >
                <span className="ui-overflow-item-copy">
                  <strong>{item.label}</strong>
                  {item.description ? <small>{item.description}</small> : null}
                </span>
              </button>
              {item.content ? <div className="ui-overflow-item-content">{item.content}</div> : null}
            </div>
          ))}
        </div>
      </ModalFrame>
    </>
  );
}
