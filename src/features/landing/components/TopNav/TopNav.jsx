import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ROUTES } from '../../../../app/router/routes';
import { useAuth } from '../../../../app/providers/AuthProvider';
import Logo from '../Logo/Logo';
import ThemeSwitch from '../../../../shared/ui/ThemeSwitch/ThemeSwitch';
import './TopNav.css';

export default function TopNav({ navItems }) {
  const { isAuthenticated } = useAuth();

  return (
    <header className="ewt-header">
      <div className="ewt-header-inner">
        <Link to={ROUTES.home} aria-label="EasyWorkTogether home">
          <Logo />
        </Link>

        <nav className="ewt-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `ewt-nav-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ewt-header-actions">
          <ThemeSwitch label="Theme" variant="compact" className="ewt-header-theme" />
          {isAuthenticated ? (
            <>
              <Link className="ewt-header-link" to={ROUTES.dashboard}>Open app</Link>
              <Link className="ewt-header-cta" to={ROUTES.workspaces}>Explore workspaces</Link>
            </>
          ) : (
            <>
              <Link className="ewt-header-link" to={ROUTES.login}>Login</Link>
              <Link className="ewt-header-cta" to={ROUTES.register}>Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
