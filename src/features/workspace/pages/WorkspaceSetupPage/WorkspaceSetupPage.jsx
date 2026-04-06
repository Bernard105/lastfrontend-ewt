import React, { useEffect, useMemo, useState } from 'react';
import AppShell from '../../../../shared/ui/AppShell/AppShell';
import SurfaceCard from '../../../../shared/ui/SurfaceCard/SurfaceCard';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import AppButton from '../../../../shared/ui/AppButton/AppButton';
import ModalFrame from '../../../../shared/ui/ModalFrame/ModalFrame';
import InitialAvatar from '../../../../shared/ui/InitialAvatar/InitialAvatar';
import { useAuth } from '../../../../app/providers/AuthProvider';
import { useLanguage } from '../../../../app/providers/LanguageProvider';
import { authService, uploadService } from '../../../../shared/lib/services';
import { useToast } from '../../../../shared/ui/ToastProvider/ToastProvider';
import { formatPublicUserId, maskEmail, resolveApiAssetUrl } from '../../../../shared/lib/formatters';
import './WorkspaceSetupPage.css';

export default function WorkspaceSetupPage() {
  const { user, logout, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const [summary, setSummary] = useState(null);
  const [busy, setBusy] = useState('');
  const [modal, setModal] = useState('');
  const [showAvatarLinkField, setShowAvatarLinkField] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', avatar_url: '' });
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '' });

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      avatar_url: user?.avatar_url || '',
    });
  }, [user?.name, user?.avatar_url]);

  useEffect(() => {
    authService.getProfileSummary().then(setSummary).catch(() => setSummary(null));
  }, [user?.id]);

  const avatarUrl = useMemo(() => resolveApiAssetUrl(profileForm.avatar_url), [profileForm.avatar_url]);
  const publicUserId = useMemo(() => formatPublicUserId(user?.public_user_id), [user?.public_user_id]);

  const handleProfileSave = async (event) => {
    event.preventDefault();
    setBusy('profile');
    try {
      await authService.updateProfile({
        name: profileForm.name,
        avatar_url: profileForm.avatar_url || null,
      });
      await refreshProfile();
      showToast({ tone: 'success', title: t('profile.profileUpdated', 'Profile updated') });
      setModal('');
    } catch (error) {
      showToast({ tone: 'error', title: t('profile.editProfile', 'Edit profile'), description: error.message || 'Unable to update profile.' });
    } finally {
      setBusy('');
    }
  };

  const handleAvatarUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setBusy('avatar');
    try {
      const asset = await uploadService.uploadAsset(file);
      const nextUrl = asset.url || asset.file_url || `/api/files/${asset.public_id}`;
      setProfileForm((current) => ({ ...current, avatar_url: nextUrl }));
      showToast({ tone: 'success', title: t('profile.avatarUpdated', 'Avatar uploaded. Save your profile to persist the new avatar.') });
    } catch (error) {
      showToast({ tone: 'error', title: t('profile.avatar', 'Avatar'), description: error.message || 'Unable to upload avatar.' });
    } finally {
      setBusy('');
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    setBusy('password');
    try {
      await authService.changePassword({ oldPassword: passwordForm.oldPassword, newPassword: passwordForm.newPassword });
      showToast({ tone: 'success', title: t('profile.securityUpdated', 'Password changed successfully. Please sign in again.') });
      setPasswordForm({ oldPassword: '', newPassword: '' });
      setModal('');
      await logout();
    } catch (error) {
      showToast({ tone: 'error', title: t('profile.security', 'Security'), description: error.message || 'Unable to change password.' });
    } finally {
      setBusy('');
    }
  };

  return (
    <AppShell
      title={t('profile.title', 'Profile')}
      subtitle={t('profile.subtitle', 'Keep profile information and account security clean, while connections move to the header panel.')}
      helpText={t('profile.connectionsMoved', 'Connections have been moved to the header panel for a simpler profile screen.')}
    >
      <div className="profile-page-grid">
        <SurfaceCard title={t('profile.summary', 'Account summary')}>
          <div className="profile-summary-shell">
            <div className="profile-summary-main">
              <InitialAvatar name={profileForm.name || user?.name || user?.email || 'User'} src={avatarUrl || resolveApiAssetUrl(user?.avatar_url)} size="xl" />
              <div>
                <strong>{user?.name || 'User'}</strong>
                <p>{publicUserId || maskEmail(user?.email) || 'Account active'}</p>
                <small>{summary?.user?.email_hint || user?.email_hint || maskEmail(user?.email)}</small>
              </div>
            </div>
            <div className="profile-status-row">
              <StatusBadge tone="success">{t('profile.avatarReady', 'Profile ready')}</StatusBadge>
              <StatusBadge tone="info">{t('profile.accountStatus', 'Account status')}</StatusBadge>
            </div>
          </div>
          <div className="profile-summary-grid">
            <div className="profile-summary-item">
              <span>{t('profile.memberSince', 'Member since')}</span>
              <strong>{summary?.user?.created_at ? new Date(summary.user.created_at).toLocaleDateString() : '—'}</strong>
            </div>
            <div className="profile-summary-item">
              <span>Email</span>
              <strong>{summary?.user?.email_hint || user?.email_hint || maskEmail(user?.email)}</strong>
            </div>
            <div className="profile-summary-item">
              <span>User code</span>
              <strong>{publicUserId || '—'}</strong>
            </div>
            <div className="profile-summary-item">
              <span>{t('profile.actionsTitle', 'Profile tools')}</span>
              <strong>{t('profile.connectionsMoved', 'Connections have been moved to the header panel for a simpler profile screen.')}</strong>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard title={t('profile.actionsTitle', 'Profile tools')}>
          <div className="profile-action-stack">
            <button type="button" className="profile-action-card" onClick={() => setModal('profile')}>
              <strong>{t('profile.editProfile', 'Edit profile')}</strong>
              <p>{t('profile.editDescription', 'Update the name and avatar shown across header, profile, members, and messenger.')}</p>
            </button>
            <button type="button" className="profile-action-card" onClick={() => setModal('security')}>
              <strong>{t('profile.security', 'Security')}</strong>
              <p>{t('profile.securityDescription', 'Change your password or sign out of the current session from one focused panel.')}</p>
            </button>
            <button type="button" className="profile-action-card" onClick={() => window.dispatchEvent(new Event('ewt:open-connections'))}>
              <strong>{t('appShell.connections', 'Connections')}</strong>
              <p>{t('profile.connectionsMoved', 'Connections have been moved to the header panel for a simpler profile screen.')}</p>
            </button>
          </div>
        </SurfaceCard>
      </div>

      <ModalFrame open={modal === 'profile'} onClose={() => setModal('')} title={t('profile.editProfile', 'Edit profile')} description={t('profile.editDescription', 'Update the name and avatar shown across header, profile, members, and messenger.')} size="lg" className="profile-modal-frame">
        <form className="profile-modal-form" onSubmit={handleProfileSave}>
          <div className="profile-avatar-row profile-avatar-row-enhanced">
            <InitialAvatar name={profileForm.name || user?.name || user?.email || 'User'} src={avatarUrl} size="xl" />
            <div className="profile-avatar-actions profile-avatar-actions-clean">
              <div className="profile-avatar-button-row">
                <label className="profile-upload-btn">
                  <input type="file" accept="image/*" hidden onChange={handleAvatarUpload} disabled={busy === 'avatar'} />
                  {busy === 'avatar' ? t('common.loading', 'Loading…') : t('profile.uploadFromDevice', 'Upload from device')}
                </label>
                <button type="button" className="profile-clear-btn" onClick={() => setShowAvatarLinkField((current) => !current)}>
                  {t('profile.useImageLink', 'Use image link')}
                </button>
                <button type="button" className="profile-clear-btn" onClick={() => setProfileForm((current) => ({ ...current, avatar_url: '' }))}>
                  {t('profile.removeAvatar', 'Remove avatar')}
                </button>
              </div>
              {showAvatarLinkField ? (
                <label>
                  <span>{t('profile.imageLink', 'Image link')}</span>
                  <input value={profileForm.avatar_url} onChange={(event) => setProfileForm((current) => ({ ...current, avatar_url: event.target.value }))} placeholder={t('profile.imageLinkPlaceholder', 'Paste a hosted image URL')} />
                </label>
              ) : null}
            </div>
          </div>

          <label>
            <span>{t('profile.displayName', 'Display name')}</span>
            <input value={profileForm.name} onChange={(event) => setProfileForm((current) => ({ ...current, name: event.target.value }))} required />
          </label>

          <div className="profile-modal-actions">
            <AppButton type="button" variant="ghost" onClick={() => setModal('')}>{t('common.cancel', 'Cancel')}</AppButton>
            <AppButton type="submit" disabled={busy === 'profile'}>{busy === 'profile' ? t('common.loading', 'Loading…') : t('profile.saveProfile', 'Save profile')}</AppButton>
          </div>
        </form>
      </ModalFrame>

      <ModalFrame open={modal === 'security'} onClose={() => setModal('')} title={t('profile.security', 'Security')} description={t('profile.securityDescription', 'Change your password or sign out of the current session from one focused panel.')} size="lg" className="profile-modal-frame">
        <div className="profile-security-grid profile-security-grid-clean">
          <form className="profile-modal-form" onSubmit={handlePasswordChange}>
            <label>
              <span>{t('profile.currentPassword', 'Current password')}</span>
              <input type="password" value={passwordForm.oldPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, oldPassword: event.target.value }))} required />
            </label>
            <label>
              <span>{t('profile.newPassword', 'New password')}</span>
              <input type="password" value={passwordForm.newPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))} required />
            </label>
            <div className="profile-modal-actions">
              <AppButton type="button" variant="ghost" onClick={() => setModal('')}>{t('common.cancel', 'Cancel')}</AppButton>
              <AppButton type="submit" disabled={busy === 'password'}>{busy === 'password' ? t('common.loading', 'Loading…') : t('profile.updatePassword', 'Update password')}</AppButton>
            </div>
          </form>
          <div className="profile-session-box profile-session-box-clean">
            <strong>{t('profile.session', 'Session')}</strong>
            <p>{t('profile.securityDescription', 'Change your password or sign out of the current session from one focused panel.')}</p>
            <button type="button" className="profile-danger-btn" onClick={logout}>{t('profile.signOutNow', 'Sign out now')}</button>
          </div>
        </div>
      </ModalFrame>
    </AppShell>
  );
}
