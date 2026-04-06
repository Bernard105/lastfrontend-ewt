import React, { useMemo } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ROUTES, SYSTEM_ADMIN_NAV } from '../../../app/router/routes';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { useAuth } from '../../../app/providers/AuthProvider';
import ThemeSwitch from '../ThemeSwitch/ThemeSwitch';
import InitialAvatar from '../InitialAvatar/InitialAvatar';
import StatusBadge from '../StatusBadge/StatusBadge';
import { formatPublicUserId, getSafeSecondaryText, resolveApiAssetUrl } from '../../lib/formatters';
import logoMarkUrl from '../../../assets/brand/ewt-logo.png';
import './AdminShell.css';

export default function AdminShell({ title, subtitle, actions = null, children }) {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { user, logout } = useAuth();

  const avatarUrl = useMemo(() => resolveApiAssetUrl(user?.avatar_url), [user?.avatar_url]);
  const userHandle = useMemo(() => formatPublicUserId(user?.public_user_id), [user?.public_user_id]);
  const userSecondary = useMemo(
    () => getSafeSecondaryText({ public_user_id: user?.public_user_id, email_hint: user?.email_hint, email: user?.email }, 'System admin'),
    [user?.email, user?.email_hint, user?.public_user_id],
  );

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.login, { replace: true });
  };

  return (
    <div className={`admin-shell theme-${theme}`}>
      <aside className="admin-shell-sidebar">
        <div className="admin-shell-sidebar-inner">
          <Link to={ROUTES.adminOverview} className="admin-shell-brand">
            <img src={logoMarkUrl} alt="EasyWorkTogether" />
            <div>
              <strong>EasyWorkTogether</strong>
              <span>Platform control center</span>
            </div>
          </Link>

          <div className="admin-shell-sidebar-meta">
            <StatusBadge tone="warning">System admin</StatusBadge>
            <p>Global visibility across users, workspaces, tasks and platform activity.</p>
          </div>

          <nav className="admin-shell-nav" aria-label="System admin navigation">
            {SYSTEM_ADMIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `admin-shell-nav-link ${isActive ? 'active' : ''}`}
              >
                <span>{item.label}</span>
                <small>{item.hint}</small>
              </NavLink>
            ))}
          </nav>

          <div className="admin-shell-sidebar-footer">
            <div className="admin-shell-user-card">
              <InitialAvatar name={user?.name || user?.email || 'System Admin'} src={avatarUrl} size="md" />
              <div>
                <strong>{user?.name || 'System Admin'}</strong>
                <p>{userSecondary}</p>
                {userHandle ? <small>{userHandle}</small> : null}
              </div>
            </div>

            <div className="admin-shell-footer-actions">
              <Link className="ui-button ui-button-secondary" to={ROUTES.workspaces}>Workspace app</Link>
              <button type="button" className="ui-button ui-button-danger" onClick={handleLogout}>Sign out</button>
            </div>
          </div>
        </div>
      </aside>

      <div className="admin-shell-main">
        <header className="admin-shell-header">
          <div>
            <span className="ui-eyebrow">Platform scope</span>
            <h1>{title}</h1>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <div className="admin-shell-header-tools">
            {actions}
            <ThemeSwitch label="Theme" variant="compact" />
          </div>
        </header>

        <div className="admin-shell-mobile-nav">
          {SYSTEM_ADMIN_NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `admin-shell-mobile-link ${isActive ? 'active' : ''}`}>
              {item.label}
            </NavLink>
          ))}
        </div>

        <main className="admin-shell-content">{children}</main>
      </div>
    </div>
  );
}
