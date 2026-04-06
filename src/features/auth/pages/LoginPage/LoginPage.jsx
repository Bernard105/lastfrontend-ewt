import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import EnterpriseLogo from '../../../../shared/ui/EnterpriseLogo/EnterpriseLogo';
import { LockIcon, MailIcon, UserIcon } from '../../../../shared/ui/EnterpriseIcons/EnterpriseIcons';
import { PageGlow } from '../../../../shared/ui/EnterpriseShell/EnterpriseShell';
import AuthField from '../../components/AuthField/AuthField';
import AuthNotice from '../../components/AuthNotice/AuthNotice';
import OAuthProviderButtons from '../../components/OAuthProviderButtons/OAuthProviderButtons';
import '../../styles/AuthPages.css';
import { useAuth } from '../../../../app/providers/AuthProvider';
import { useTheme } from '../../../../app/providers/ThemeProvider';
import { useLanguage } from '../../../../app/providers/LanguageProvider';
import { authService } from '../../api/authService';
import { ROUTES } from '../../../../app/router/routes';
import AppButton from '../../../../shared/ui/AppButton/AppButton';
import { useSubmitState } from '../../../../shared/hooks/useSubmitState';
import {
  getPasswordHint,
  isValidEmailAddress,
  normalizeHumanName,
  validateHumanName,
  validateStrongPassword,
} from '../../../../shared/lib/validation';
import { APP_CONFIG } from '../../../../app/config/appConfig';

export function LoginPage() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const state = useSubmitState();
  const verified = searchParams.get('verified') === '1';
  const verifyError = searchParams.get('verify_error');
  const redirectPath = location.state?.from?.pathname || null;

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    state.clear();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.email.trim() || !form.password) return state.fail('Please enter both email and password.');

    try {
      state.start();
      const response = await login(form.email.trim(), form.password);
      navigate(redirectPath || APP_CONFIG.getDefaultAuthedRoute(response.user), { replace: true });
    } catch (error) {
      state.fail(error.message);
    } finally {
      state.done();
    }
  };

  return (
    <div className={`suite-auth-screen suite-auth-login split theme-${theme}`}>
      <PageGlow />
      <div className="suite-auth-frame wide">
        <section className="suite-login-copy">
          <span className="suite-kicker">WORKSPACE INTELLIGENCE</span>
          <h1>
            Elevate
            <br />
            Together.
          </h1>
          <p>{t('auth.signInIntro', 'Sign in to continue into your workspace, review active work and pick up where your team left off.')}</p>

          <div className="suite-trust-row">
            <div className="suite-avatar-stack">
              <span>A</span>
              <span>S</span>
              <span>D</span>
            </div>
            <div>
              <strong>Persistent workspace access</strong>
              <p>Your session stays active across refreshes so you can return directly to the workspace experience.</p>
            </div>
          </div>
        </section>

        <section className="suite-auth-card login-card">
          <Link to={ROUTES.home} aria-label="Go to landing page">
            <EnterpriseLogo compact />
          </Link>
          <div className="suite-login-heading">
            <strong>{t('auth.welcomeBack', 'Welcome back')}</strong>
            <p>{t('auth.signInSubtitle', 'Access your workspace')}</p>
          </div>

          <form className="suite-auth-form" onSubmit={handleSubmit}>
            <AuthField
              label={t('auth.emailAddress', 'EMAIL ADDRESS')}
              icon={<MailIcon />}
              placeholder="name@company.com"
              name="email"
              value={form.email}
              onChange={updateField}
              autoComplete="email"
            />
            <AuthField
              label={t('auth.password', 'PASSWORD')}
              icon={<LockIcon />}
              placeholder="••••••••"
              type="password"
              name="password"
              value={form.password}
              onChange={updateField}
              autoComplete="current-password"
            />

            <AuthNotice>{state.error || verifyError}</AuthNotice>
            <AuthNotice type="success">{verified ? 'Email verified successfully. You can log in now.' : ''}</AuthNotice>

            <AppButton block type="submit" disabled={state.submitting}>
              {state.submitting ? 'Signing in…' : t('auth.signIn', 'Sign in')}
            </AppButton>
          </form>

          <OAuthProviderButtons mode="login" />

          <div className="suite-auth-footnote">
            <Link to={ROUTES.forgotPassword}>{t('auth.forgotPassword', 'Forgot password?')}</Link>
          </div>
          <div className="suite-auth-footnote">
            {t('auth.noAccount', 'Don’t have an account?')} <Link to={ROUTES.register}>{t('auth.createOne', 'Create one')}</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
