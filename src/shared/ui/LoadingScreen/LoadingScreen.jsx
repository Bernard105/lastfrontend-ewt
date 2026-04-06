import React from 'react';

export default function LoadingScreen({ message = 'Loading workspace…' }) {
  return (
    <div className="ui-loading-screen" role="status" aria-live="polite">
      <div className="ui-loading-orb" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <strong>EasyWorkTogether</strong>
      <p>{message}</p>
    </div>
  );
}
