import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ROUTES, WORKSPACE_TOP_NAV } from '../../../app/router/routes';
import { useTheme } from '../../../app/providers/ThemeProvider';
import { useAuth } from '../../../app/providers/AuthProvider';
import { useWorkspace } from '../../../app/providers/WorkspaceProvider';
import { useLanguage } from '../../../app/providers/LanguageProvider';
import ThemeSwitch from '../ThemeSwitch/ThemeSwitch';
import StatusBadge from '../StatusBadge/StatusBadge';
import InitialAvatar from '../InitialAvatar/InitialAvatar';
import TitleWithHelp from '../TitleWithHelp/TitleWithHelp';
import NotificationCenter from '../../../features/notification/components/NotificationCenter/NotificationCenter';
import ChatDock from '../../../features/social/components/ChatDock/ChatDock';
import ConnectionsPanel from '../../../features/social/components/ConnectionsPanel/ConnectionsPanel';
import { formatPublicUserId, getSafeSecondaryText, resolveApiAssetUrl } from '../../lib/formatters';
import { isRealApiConfigured } from '../../../app/config/env';
import logoMarkUrl from '../../../assets/brand/ewt-logo.png';
import './AppShell.css';

const navItems = [...WORKSPACE_TOP_NAV];

function compactLanguageLabel(value) {
  return value === 'vi' ? 'VI' : 'EN';
}

export default function AppShell({ title, subtitle, helpText, actions, children }) {
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const { theme } = useTheme();
  const { user, logout } = useAuth();
  const { activeWorkspaceId, setActiveWorkspaceId, workspaces, activeWorkspace } = useWorkspace();
  const { t, language, setLanguage, options } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [connectionsOpen, setConnectionsOpen] = useState(false);

  const avatarUrl = useMemo(() => resolveApiAssetUrl(user?.avatar_url), [user?.avatar_url]);
  const userHandle = useMemo(() => formatPublicUserId(user?.public_user_id), [user?.public_user_id]);
  const userSecondary = useMemo(
    () => {
      if (userHandle) {
        return getSafeSecondaryText({ email_hint: user?.email_hint, email: user?.email }, t('appShell.accountActive', 'Account active'));
      }
      return getSafeSecondaryText({ public_user_id: user?.public_user_id, email_hint: user?.email_hint, email: user?.email }, t('appShell.accountActive', 'Account active'));
    },
    [t, user?.email, user?.email_hint, user?.public_user_id, userHandle],
  );
  const pageHelpText = useMemo(() => [subtitle, helpText].filter(Boolean).join(' '), [helpText, subtitle]);
  const languageOptions = useMemo(
    () => options.map((option) => ({ ...option, compactLabel: compactLanguageLabel(option.value) })),
    [options],
  );
  const activeLanguageLabel = useMemo(() => compactLanguageLabel(language), [language]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!menuRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    return () => window.removeEventListener('mousedown', handlePointerDown);
  }, [menuOpen]);

  useEffect(() => {
    const openConnections = () => setConnectionsOpen(true);
    window.addEventListener('ewt:open-connections', openConnections);
    return () => window.removeEventListener('ewt:open-connections', openConnections);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.login, { replace: true });
  };

  const handleNavigateFromMenu = (to) => {
    setMenuOpen(false);
    navigate(to);
  };

  return (
    <div className={`suite-app theme-${theme}`}>
      <aside className="suite-sidebar">
        <div className="suite-sidebar-inner">
          <div className="suite-brand-wrap">
            <Link to={ROUTES.home} className="suite-branding">
              <img src={logoMarkUrl} alt="EasyWorkTogether" className="suite-brand-logo" />
              <span>
                <span className="suite-brand-primary">EasyWork</span>
                <span className="suite-brand-accent">Together</span>
              </span>
            </Link>

            {activeWorkspace ? (
              <div className="suite-workspace-chip">
                <span>{t('appShell.workspace', 'Workspace')}</span>
                <strong>{activeWorkspace.name}</strong>
              </div>
            ) : null}

            <StatusBadge tone="success" className="suite-mode-badge">
              {isRealApiConfigured ? t('appShell.connectedWorkspace', 'Connected workspace') : t('appShell.previewWorkspace', 'Preview workspace')}
            </StatusBadge>
          </div>

          <nav className="suite-nav" aria-label="Workspace navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `suite-nav-link ${isActive ? 'active' : ''}`}
              >
                <span className="suite-nav-bullet" aria-hidden="true" />
                <span>{t(`nav.${item.label}`, item.label)}</span>
              </NavLink>
            ))}
          </nav>

          <div className="suite-sidebar-footer">
            <div className="suite-user-card">
              <InitialAvatar name={user?.name || user?.email || 'User'} src={avatarUrl} size="md" />
              <div>
                <strong>{user?.name || 'Workspace User'}</strong>
                <p>{userSecondary}</p>
                {userHandle ? <small>{userHandle}</small> : null}
              </div>
            </div>
            <button type="button" className="suite-ghost-btn" onClick={handleLogout}>
              {t('common.signOut', 'Sign out')}
            </button>
          </div>
        </div>
      </aside>

      <div className="suite-main">
        <header className="suite-control-bar">
          <div className="suite-control-primary">
            {workspaces.length ? (
              <label className="suite-select-shell suite-control-workspace">
                <span>{t('appShell.workspace', 'Workspace')}</span>
                <select
                  value={activeWorkspaceId || ''}
                  onChange={(event) => setActiveWorkspaceId(Number(event.target.value) || null)}
                >
                  {workspaces.map((workspace) => (
                    <option key={workspace.id} value={workspace.id}>
                      {workspace.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div className="suite-select-shell suite-control-workspace is-empty">
                <span>{t('appShell.workspace', 'Workspace')}</span>
                <div className="suite-empty-control">{t('appShell.noWorkspaceSelected', 'No workspace selected')}</div>
              </div>
            )}
          </div>

          <div className="suite-control-secondary">
            <div className="suite-control-cluster suite-control-cluster-utility" role="group" aria-label={t('appShell.workspaceTools', 'Workspace tools')}>
              <button type="button" className="suite-control-link" onClick={() => setConnectionsOpen(true)}>
                <span className="suite-control-link-icon" aria-hidden="true">⟷</span>
                <span>{t('appShell.connections', 'Connections')}</span>
              </button>

              <label className="suite-select-shell suite-language-control" data-language-value={activeLanguageLabel}>
                <span>{t('common.language', 'Language')}</span>
                <select value={language} onChange={(event) => setLanguage(event.target.value)} aria-label={t('common.language', 'Language')}>
                  {languageOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.compactLabel}
                    </option>
                  ))}
                </select>
              </label>

              <ThemeSwitch label={t('appShell.theme', 'Theme')} variant="compact" className="suite-theme-control" />
            </div>

            <div className="suite-control-cluster suite-control-cluster-account" role="group" aria-label={t('appShell.accountControls', 'Account controls')}>
              <NotificationCenter />

              <div className="suite-avatar-menu" ref={menuRef}>
                <button
                  type="button"
                  className={`suite-avatar-btn ${menuOpen ? 'is-open' : ''}`}
                  onClick={() => setMenuOpen((current) => !current)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label={t('appShell.accountMenu', 'Open account menu')}
                >
                  <InitialAvatar name={user?.name || user?.email || 'User'} src={avatarUrl} size="md" />
                  <span className="suite-avatar-btn-copy">
                    <strong>{user?.name || 'User'}</strong>
                    <small>{userSecondary || t('appShell.signedIn', 'Signed in')}</small>
                  </span>
                  <span className="suite-avatar-caret" aria-hidden="true">▾</span>
                </button>

                {menuOpen ? (
                  <div className="suite-avatar-menu-panel ui-animate-in" role="menu">
                    <div className="suite-avatar-menu-summary">
                      <InitialAvatar name={user?.name || user?.email || 'User'} src={avatarUrl} size="lg" />
                      <div>
                        <strong>{user?.name || 'User'}</strong>
                        <p>{userSecondary || t('appShell.accountActive', 'Account active')}</p>
                        {userHandle ? <small>{userHandle}</small> : null}
                      </div>
                    </div>
                    <button type="button" className="suite-avatar-menu-link" onClick={() => handleNavigateFromMenu(ROUTES.profile)}>
                      {t('appShell.profileSettings', 'Profile settings')}
                    </button>
                    <button type="button" className="suite-avatar-menu-link" onClick={() => setConnectionsOpen(true)}>
                      {t('appShell.connections', 'Connections')}
                    </button>
                    <button type="button" className="suite-avatar-menu-link" onClick={() => handleNavigateFromMenu(ROUTES.workspaces)}>
                      {t('appShell.workspaceHub', 'Workspace hub')}
                    </button>
                    {user?.is_system_admin ? (
                      <button type="button" className="suite-avatar-menu-link" onClick={() => handleNavigateFromMenu(ROUTES.adminOverview)}>
                        {t('appShell.platformAdmin', 'Platform admin')}
                      </button>
                    ) : null}
                    <button type="button" className="suite-avatar-menu-link is-danger" onClick={handleLogout}>
                      {t('common.signOut', 'Sign out')}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <div className="suite-mobile-nav-wrap">
          <nav className="suite-mobile-nav">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `suite-mobile-link ${isActive ? 'active' : ''}`}
              >
                {t(`nav.${item.label}`, item.label)}
              </NavLink>
            ))}
          </nav>
        </div>

        <main className="suite-page-body">
          {(title || subtitle || actions) ? (
            <section className="suite-page-intro ui-animate-in">
              <div>
                <span className="ui-eyebrow">{activeWorkspace ? activeWorkspace.name : t('appShell.workspace', 'Workspace')}</span>
                {title ? (
                  <h1>
                    {pageHelpText ? <TitleWithHelp title={title} helpText={pageHelpText} /> : title}
                  </h1>
                ) : null}
              </div>
              {actions ? <div className="suite-page-actions">{actions}</div> : null}
            </section>
          ) : null}
          {children}
        </main>
      </div>

      <ConnectionsPanel open={connectionsOpen} onClose={() => setConnectionsOpen(false)} />
      <ChatDock />
    </div>
  );
}
