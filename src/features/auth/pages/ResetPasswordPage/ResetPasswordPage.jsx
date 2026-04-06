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

export function ResetPasswordPage() {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const state = useSubmitState();
  const [fieldErrors, setFieldErrors] = useState({ token: '', newPassword: '', confirmPassword: '' });
  const [form, setForm] = useState({
    token: searchParams.get('token') || '',
    newPassword: '',
    confirmPassword: '',
  });
  const [successMessage, setSuccessMessage] = useState('');

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
    state.clear();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextFieldErrors = {
      token: form.token.trim() ? '' : 'Reset token is required.',
      newPassword: validateStrongPassword(form.newPassword, { label: 'New password' }),
      confirmPassword: form.newPassword === form.confirmPassword ? '' : 'Confirmation password does not match.',
    };

    setFieldErrors(nextFieldErrors);
    const firstError = Object.values(nextFieldErrors).find(Boolean);
    if (firstError) return state.fail(firstError);

    try {
      state.start();
      const response = await authService.resetPassword({
        token: form.token.trim(),
        newPassword: form.newPassword,
      });
      setSuccessMessage(response.message || 'Password updated successfully');
      setFieldErrors({ token: '', newPassword: '', confirmPassword: '' });
      setForm((current) => ({ ...current, newPassword: '', confirmPassword: '' }));
    } catch (error) {
      state.fail(error.message);
    } finally {
      state.done();
    }
  };

  return (
    <div className={`suite-auth-screen suite-auth-reset theme-${theme}`}>
      <PageGlow />
      <div className="suite-auth-frame compact">
        <div className="suite-auth-header centered">
          <Link to={ROUTES.home} aria-label="Go to landing page">
            <EnterpriseLogo subtitle={null} />
          </Link>
        </div>

        <section className="suite-auth-card narrow">
          <h2>Reset password</h2>
          <p>Enter the reset token and set a new password. Existing sessions will be signed out after the password changes.</p>

          <form className="suite-auth-form" onSubmit={handleSubmit}>
            <AuthField
              label="RESET TOKEN"
              icon={<MailIcon />}
              placeholder="Paste reset token"
              name="token"
              value={form.token}
              onChange={updateField}
              autoComplete="off"
              error={fieldErrors.token}
            />
            <AuthField
              label="NEW PASSWORD"
              icon={<LockIcon />}
              placeholder="••••••••"
              type="password"
              name="newPassword"
              value={form.newPassword}
              onChange={updateField}
              autoComplete="new-password"
              maxLength={64}
              error={fieldErrors.newPassword}
              hint={getPasswordHint()}
            />
            <AuthField
              label="CONFIRM PASSWORD"
              icon={<LockIcon />}
              placeholder="••••••••"
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={updateField}
              autoComplete="new-password"
              maxLength={64}
              error={fieldErrors.confirmPassword}
            />

            <AuthNotice>{state.error}</AuthNotice>
            <AuthNotice type="success">{successMessage}</AuthNotice>

            <AppButton block type="submit" disabled={state.submitting}>
              {state.submitting ? 'Resetting password…' : 'Reset password'}
            </AppButton>
          </form>

          {successMessage ? (
            <AppButton variant="ghost" block type="button" onClick={() => navigate(ROUTES.login)}>
              Go to Login
            </AppButton>
          ) : null}

          <Link className="suite-backlink" to={ROUTES.forgotPassword}>
            ← Back to forgot password
          </Link>
        </section>
      </div>
    </div>
  );
}
