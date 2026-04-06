import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../../../app/router/routes';
import TopNav from '../../components/TopNav/TopNav';
import HeroVisual from '../../components/HeroVisual/HeroVisual';
import FeatureCard from '../../components/FeatureCard/FeatureCard';
import Footer from '../../components/Footer/Footer';
import { useTheme } from '../../../../app/providers/ThemeProvider';
import { useAuth } from '../../../../app/providers/AuthProvider';
import '../../../../shared/ui/EnterpriseLogo/EnterpriseLogo.css';
import './EnterpriseLandingPage.css';

const navItems = [
  { label: 'Overview', to: ROUTES.home, end: true },
  { label: 'Workspaces', to: ROUTES.workspaces },
  { label: 'Tasks', to: ROUTES.tasks },
  { label: 'Analytics', to: ROUTES.analytics },
  { label: 'Members', to: ROUTES.members },
];

const featureCards = [
  {
    title: 'Workspace orchestration built for real teams',
    description:
      'Launch workspaces, assign ownership, and keep every team aligned with a clear operating structure from day one.',
    badge1: 'WORKSPACES',
    badge2: 'OWNER FLOW',
    variant: 'large-left',
    icon: '⌘',
  },
  {
    title: 'Task board with filters, voting and clean editor UX',
    description:
      'Plan, prioritise and deliver work with fast assignment, clean estimation and a sharper execution flow.',
    variant: 'small',
    icon: '✓',
  },
  {
    title: 'Members and invitations',
    description:
      'Invite teammates, update roles and transfer ownership with safer confirmation flows and better empty states.',
    variant: 'small',
    icon: '◎',
  },
  {
    title: 'Analytics from live workspace data',
    description:
      'Track delivery, workload and deadline pressure with analytics grounded in live workspace activity.',
    cta: 'Open analytics',
    ctaTo: ROUTES.analytics,
    variant: 'wide',
    icon: '◫',
  },
];

const metrics = [
  { value: '6', label: 'CORE APP SURFACES' },
  { value: '8', label: 'CORE PRODUCT JOURNEYS' },
  { value: 'OAuth + Email', label: 'AUTH OPTIONS' },
  { value: 'Mobile → Desktop', label: 'RESPONSIVE RANGE' },
];

const footerColumns = [
  {
    title: 'PRODUCT',
    links: [
      { label: 'Workspaces', to: ROUTES.workspaces },
      { label: 'Tasks', to: ROUTES.tasks },
      { label: 'Analytics', to: ROUTES.analytics },
      { label: 'Workspace access', to: `${ROUTES.workspaces}?panel=access` },
    ],
  },
  {
    title: 'ACCOUNT',
    links: [
      { label: 'Login', to: ROUTES.login },
      { label: 'Register', to: ROUTES.register },
      { label: 'Forgot password', to: ROUTES.forgotPassword },
      { label: 'Profile', to: ROUTES.profile },
    ],
  },
  {
    title: 'TEAM',
    links: [
      { label: 'Members', to: ROUTES.members },
      { label: 'Tasks', to: ROUTES.tasks },
      { label: 'Dashboard', to: ROUTES.dashboard },
      { label: 'Profile', to: ROUTES.profile },
    ],
  },
];

export default function EnterpriseLandingPage() {
  const { theme } = useTheme();
  const { isAuthenticated } = useAuth();

  return (
    <div className={`ewt-page theme-${theme}`}>
      <div className="ewt-background-glow ewt-glow-left" />
      <div className="ewt-background-glow ewt-glow-right" />

      <TopNav navItems={navItems} />

      <main className="ewt-main">
        <section className="ewt-hero ui-animate-in">
          <div className="ewt-version-pill">
            <span className="dot" />
            Workspace suite ready
          </div>

          <h1 className="ewt-hero-title">
            Organize delivery with
            <br />
            <span>EasyWorkTogether</span>
          </h1>

          <p className="ewt-hero-subtitle">
            A collaborative workspace for teams that need clearer ownership, faster task execution and a polished SaaS-style operating experience.
          </p>

          <div className="ewt-hero-actions">
            {isAuthenticated ? (
              <>
                <Link className="ewt-btn ewt-btn-primary" to={ROUTES.dashboard}>
                  Open workspace
                </Link>
                <Link className="ewt-btn ewt-btn-tertiary" to={ROUTES.workspaces}>
                  Explore workspaces
                </Link>
              </>
            ) : (
              <>
                <Link className="ewt-btn ewt-btn-primary" to={ROUTES.register}>
                  Create account
                </Link>
                <Link className="ewt-btn ewt-btn-secondary" to={ROUTES.login}>
                  Sign in
                </Link>
                <Link className="ewt-btn ewt-btn-tertiary" to={ROUTES.workspaces}>
                  Explore workspaces
                </Link>
              </>
            )}
          </div>
          <HeroVisual />
        </section>

        <section className="ewt-capabilities ui-animate-in">
          <div className="ewt-section-heading">
            <div>
              <span className="ewt-section-kicker">PRODUCT CAPABILITIES</span>
              <h2>Designed around the workflows teams actually need</h2>
            </div>

            <p>
              From workspace setup to analytics, every surface is framed around planning, delivery and team coordination rather than raw technical features.
            </p>
          </div>

          <div className="ewt-feature-grid">
            {featureCards.map((item) => (
              <FeatureCard key={item.title} item={item} />
            ))}
          </div>
        </section>

        <section className="ewt-metrics ui-animate-in">
          {metrics.map((metric) => (
            <div key={metric.label} className="ewt-metric-item">
              <strong>{metric.value}</strong>
              <span>{metric.label}</span>
            </div>
          ))}
        </section>

        <section className="ewt-cta-section ui-animate-in">
          <div className="ewt-cta-card">
            <div>
              <span className="ewt-section-kicker">READY TO DEMO</span>
              <h2>
                Show a polished product,
                <br />
                not just a working CRUD demo.
              </h2>
              <p>
                This refresh keeps the underlying product logic intact while making the experience feel more intentional, trustworthy and demo-ready.
              </p>
            </div>
            <div className="ewt-cta-actions">
              <Link className="ewt-btn ewt-btn-light" to={isAuthenticated ? ROUTES.dashboard : ROUTES.login}>
                {isAuthenticated ? 'Open app' : 'Sign in'}
              </Link>
              <Link className="ewt-btn ewt-btn-secondary" to={isAuthenticated ? ROUTES.workspaces : ROUTES.register}>
                {isAuthenticated ? 'Explore workspaces' : 'Start now'}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer footerColumns={footerColumns} />
    </div>
  );
}
