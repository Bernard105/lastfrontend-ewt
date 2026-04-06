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

export function OAuthCallbackPage() {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { completeSession } = useAuth();
  const [message, setMessage] = useState('Completing OAuth sign-in…');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const providerError = searchParams.get('error');
    const code = searchParams.get('code');

    const finalize = async () => {
      if (providerError) {
        if (!active) return;
        setError(providerError);
        setMessage('OAuth sign-in did not complete.');
        return;
      }

      if (!code) {
        if (!active) return;
        setError('Missing OAuth handoff code. Please try again.');
        setMessage('OAuth sign-in did not complete.');
        return;
      }

      try {
        const response = await authService.exchangeOAuthCode(code);
        if (!active) return;
        completeSession(response.session_token || response.access_token, response.user);
        window.history.replaceState({}, document.title, ROUTES.oauthCallback);
        navigate(APP_CONFIG.defaultAuthedRoute, { replace: true });
      } catch (exchangeError) {
        if (!active) return;
        setError(exchangeError.message || 'OAuth sign-in could not be completed.');
        setMessage('OAuth sign-in did not complete.');
        window.history.replaceState({}, document.title, ROUTES.oauthCallback);
      }
    };

    finalize();
    return () => {
      active = false;
    };
  }, [completeSession, navigate, searchParams]);

  return (
    <div className={`suite-auth-screen suite-auth-login split theme-${theme}`}>
      <PageGlow />
      <div className="suite-auth-frame compact">
        <section className="suite-auth-card narrow">
          <h2>OAuth Login</h2>
          <p>{message}</p>
          <AuthNotice>{error}</AuthNotice>
          {error ? (
            <AppButton to={ROUTES.login} block>
              Back to sign in
            </AppButton>
          ) : null}
        </section>
      </div>
    </div>
  );
}
