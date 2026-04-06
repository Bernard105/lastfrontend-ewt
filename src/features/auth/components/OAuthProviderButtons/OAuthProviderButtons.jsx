import React, { useEffect, useMemo, useState } from 'react';
import { GitHubIcon, GoogleIcon } from '../../../../shared/ui/EnterpriseIcons/EnterpriseIcons';
import { authService } from '../../../../shared/lib/services';
import { useLanguage } from '../../../../app/providers/LanguageProvider';

const PROVIDER_META = {
  google: { label: 'Google', icon: <GoogleIcon /> },
  github: { label: 'GitHub', icon: <GitHubIcon /> },
};

export default function OAuthProviderButtons({ mode = 'login' }) {
  const [providers, setProviders] = useState([]);
  const { t } = useLanguage();

  useEffect(() => {
    let active = true;
    authService
      .getOAuthProviders()
      .then((response) => {
        if (!active) return;
        setProviders((response.providers || []).filter((provider) => provider.enabled));
      })
      .catch(() => {
        if (!active) return;
        setProviders([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const renderedProviders = useMemo(() => providers.filter((provider) => PROVIDER_META[provider.provider]), [providers]);
  if (!renderedProviders.length) return null;

  return (
    <div className="suite-auth-oauth-stack">
      <div className="suite-auth-oauth-divider">
        <span>{t('auth.continueWith', 'Or continue with')}</span>
      </div>
      <div className="suite-auth-oauth-row">
        {renderedProviders.map((provider) => {
          const meta = PROVIDER_META[provider.provider];
          const label = mode === 'login'
            ? t(`auth.signInWith${meta.label}`, `Sign in with ${meta.label}`)
            : `Continue with ${meta.label}`;
          return (
            <button
              key={provider.provider}
              type="button"
              className={`suite-oauth-icon-btn suite-oauth-icon-btn-${provider.provider}`}
              onClick={() => window.location.assign(authService.getOAuthStartUrl(provider.provider))}
              aria-label={label}
              title={label}
            >
              {meta.icon}
            </button>
          );
        })}
      </div>
      <p className="suite-auth-oauth-note">{t('auth.oauthReady', 'Google and GitHub sign-in become available after you set the provider env on Render and the frontend URL on Vercel.')}</p>
    </div>
  );
}
