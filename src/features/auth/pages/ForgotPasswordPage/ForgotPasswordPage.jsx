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

export function ForgotPasswordPage() {
  const { theme } = useTheme();
  const state = useSubmitState();
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return state.fail('Please enter the work email used for this account.');
    if (!isValidEmailAddress(normalizedEmail)) return state.fail('Please enter a valid work email.');

    try {
      state.start();
      const response = await authService.forgotPassword({ email: normalizedEmail });
      setResult(response);
    } catch (error) {
      state.fail(error.message);
    } finally {
      state.done();
    }
  };

  return (
    <div className={`suite-auth-screen suite-auth-forgot theme-${theme}`}>
      <PageGlow />
      <div className="suite-auth-frame compact">
        <div className="suite-auth-header centered">
          <Link to={ROUTES.home} aria-label="Go to landing page">
            <EnterpriseLogo subtitle="Password recovery" />
          </Link>
        </div>

        <section className="suite-auth-card narrow">
          <div className="suite-card-icon-block">↺</div>
          <h2>Forgot password?</h2>
          <p>
            Enter the work email on this account and we will prepare a password reset path for you. If a direct reset link is available, you can open it below.
          </p>

          <form className="suite-auth-form" onSubmit={handleSubmit}>
            <AuthField
              label="WORK EMAIL"
              icon={<MailIcon />}
              placeholder="name@company.com"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              inputProps={{ inputMode: 'email' }}
            />

            <AuthNotice>{state.error}</AuthNotice>
            <AuthNotice type="info">{result?.message}</AuthNotice>

            <AppButton block type="submit" disabled={state.submitting}>
              {state.submitting ? 'Preparing reset access…' : 'Continue'}
            </AppButton>
          </form>

          {result?.reset_url ? (
            <div className="suite-inline-notice success">
              <div>The reset link remains available for 60 minutes.</div>
              <a href={result.reset_url}>Open reset link</a>
            </div>
          ) : null}

          <AppButton to={ROUTES.login} variant="ghost" block>
            Back to sign in
          </AppButton>
          <Link className="suite-backlink" to={ROUTES.register}>
            ← Create a new account
          </Link>
        </section>
      </div>
    </div>
  );
}
