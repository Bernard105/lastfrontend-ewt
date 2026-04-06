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

export function RegisterPage() {
  const { theme } = useTheme();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', agree: true });
  const [fieldErrors, setFieldErrors] = useState({ name: '', email: '', password: '' });
  const [result, setResult] = useState(null);
  const state = useSubmitState();

  const updateField = (event) => {
    const { name, value, checked, type } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));

    if (name !== 'agree') {
      setFieldErrors((current) => ({ ...current, [name]: '' }));
      state.clear();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const normalizedName = normalizeHumanName(form.name);
    const normalizedEmail = form.email.trim().toLowerCase();
    const nextFieldErrors = {
      name: validateHumanName(normalizedName, { label: 'Full name' }),
      email: normalizedEmail && !isValidEmailAddress(normalizedEmail) ? 'Please enter a valid work email.' : '',
      password: validateStrongPassword(form.password),
    };

    if (!normalizedEmail) {
      nextFieldErrors.email = 'Work email is required.';
    }

    setFieldErrors(nextFieldErrors);
    const firstError = Object.values(nextFieldErrors).find(Boolean);
    if (firstError) return state.fail(firstError);
    if (!form.agree) return state.fail('Please agree to the terms before creating your account.');

    try {
      state.start();
      const response = await register({
        name: normalizedName,
        email: normalizedEmail,
        password: form.password,
      });
      setResult(response);
      setFieldErrors({ name: '', email: '', password: '' });
      setForm({ name: '', email: '', password: '', agree: true });
    } catch (error) {
      state.fail(error.message);
    } finally {
      state.done();
    }
  };

  return (
    <div className={`suite-auth-screen suite-auth-register theme-${theme}`}>
      <PageGlow />
      <div className="suite-auth-frame">
        <div className="suite-auth-header centered">
          <Link to={ROUTES.home} aria-label="Go to landing page">
            <EnterpriseLogo subtitle="Workspace sign up" />
          </Link>
        </div>

        <section className="suite-auth-card">
          <h2>Create Account</h2>
          <p>Create your account to launch or join a workspace and start collaborating with your team.</p>

          <form className="suite-auth-form" onSubmit={handleSubmit}>
            <AuthField
              label="FULL NAME"
              icon={<UserIcon />}
              placeholder="Nguyen Van A"
              name="name"
              value={form.name}
              onChange={updateField}
              autoComplete="name"
              maxLength={60}
              error={fieldErrors.name}
              hint="Use the name teammates will recognise in workspaces, tasks and invitations."
            />
            <AuthField
              label="WORK EMAIL"
              icon={<MailIcon />}
              placeholder="name@company.com"
              name="email"
              value={form.email}
              onChange={updateField}
              autoComplete="email"
              error={fieldErrors.email}
              inputProps={{ inputMode: 'email' }}
            />
            <AuthField
              label="PASSWORD"
              icon={<LockIcon />}
              placeholder="••••••••••••"
              type="password"
              name="password"
              value={form.password}
              onChange={updateField}
              autoComplete="new-password"
              maxLength={64}
              error={fieldErrors.password}
              hint={getPasswordHint()}
            />

            <AuthNotice>{state.error}</AuthNotice>
            <AuthNotice type="info">{result?.message}</AuthNotice>

            <label className="suite-checkline">
              <input type="checkbox" name="agree" checked={form.agree} onChange={updateField} />
              <span>
                I agree to the <a href="/#">Terms of Service</a> and <a href="/#">Privacy Policy</a>.
              </span>
            </label>

            <AppButton block type="submit" disabled={state.submitting}>
              {state.submitting ? 'Creating account…' : 'Create Account'}
            </AppButton>
          </form>

          <OAuthProviderButtons mode="register" />

          {result?.verification_url ? (
            <div className="suite-inline-notice success">
              <div>Open the account verification link below to continue setting up this account.</div>
              <a href={result.verification_url}>Open verification link</a>
            </div>
          ) : null}

          <div className="suite-auth-footnote">
            Already have an account? <Link to={ROUTES.login}>Sign in</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
