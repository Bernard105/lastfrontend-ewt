import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ConfirmDialogContext = createContext(null);

export function ConfirmDialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);

  const closeDialog = useCallback((result) => {
    setDialog((current) => {
      if (!current) return null;
      current.resolve(result);
      return null;
    });
  }, []);

  const confirm = useCallback((options) => {
    return new Promise((resolve) => {
      setDialog({
        title: options.title || 'Are you sure?',
        description: options.description || 'Please confirm that you want to continue.',
        confirmLabel: options.confirmLabel || 'Confirm',
        cancelLabel: options.cancelLabel || 'Cancel',
        tone: options.tone || 'default',
        resolve,
      });
    });
  }, []);

  const value = useMemo(() => ({ confirm }), [confirm]);

  return (
    <ConfirmDialogContext.Provider value={value}>
      {children}
      {dialog ? (
        <div className="ui-modal-backdrop" role="presentation">
          <div className="ui-modal ui-animate-in" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
            <div className="ui-modal-header">
              <span className={`ui-status-dot ${dialog.tone === 'danger' ? 'danger' : 'info'}`} aria-hidden="true" />
              <div>
                <h2 id="confirm-dialog-title">{dialog.title}</h2>
                <p>{dialog.description}</p>
              </div>
            </div>
            <div className="ui-modal-actions">
              <button type="button" className="ui-button ui-button-secondary" onClick={() => closeDialog(false)}>
                {dialog.cancelLabel}
              </button>
              <button type="button" className={`ui-button ${dialog.tone === 'danger' ? 'ui-button-danger' : 'ui-button-primary'}`} onClick={() => closeDialog(true)}>
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </ConfirmDialogContext.Provider>
  );
}

export function useConfirmDialog() {
  const context = useContext(ConfirmDialogContext);
  if (!context) {
    throw new Error('useConfirmDialog must be used within ConfirmDialogProvider');
  }
  return context;
}
