import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

function createToastId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((item) => item.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const showToast = useCallback((input) => {
    const config = typeof input === 'string' ? { title: input } : input;
    const id = config.id || createToastId();
    const nextToast = {
      id,
      tone: config.tone || 'info',
      title: config.title || 'Done',
      description: config.description || '',
      duration: typeof config.duration === 'number' ? config.duration : 3600,
    };

    setToasts((current) => [...current.filter((item) => item.id !== id), nextToast].slice(-4));

    const previousTimer = timersRef.current.get(id);
    if (previousTimer) window.clearTimeout(previousTimer);

    const timer = window.setTimeout(() => dismissToast(id), nextToast.duration);
    timersRef.current.set(id, timer);

    return id;
  }, [dismissToast]);

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="ui-toast-viewport" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div key={toast.id} className={`ui-toast ui-toast-${toast.tone} ui-animate-in`} role="status">
            <div className="ui-toast-body">
              <strong>{toast.title}</strong>
              {toast.description ? <p>{toast.description}</p> : null}
            </div>
            <button
              type="button"
              className="ui-close-button ui-close-button-absolute ui-toast-dismiss"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}
