import React, { useEffect, useMemo, useState } from 'react';
import AppButton from '../../../../shared/ui/AppButton/AppButton';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import { workspaceService } from '../../../../shared/lib/services';
import { formatDate, formatWorkspaceRole, getSafeSecondaryText } from '../../../../shared/lib/formatters';
import { useWorkspace } from '../../../../app/providers/WorkspaceProvider';
import { useToast } from '../../../../shared/ui/ToastProvider/ToastProvider';
import { useLanguage } from '../../../../app/providers/LanguageProvider';
import './WorkspaceAccessPanel.css';

export default function WorkspaceAccessPanel({ active = true, compact = false, onComplete = null }) {
  const { activeWorkspace, activeWorkspaceId, refreshWorkspaces, setActiveWorkspaceId } = useWorkspace();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const [form, setForm] = useState({ email: '', role: 'member' });
  const [workspaceInvitations, setWorkspaceInvitations] = useState([]);
  const [pendingForMe, setPendingForMe] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');

  const canManageInvitations = activeWorkspace?.role === 'owner' || activeWorkspace?.role === 'admin';

  const loadData = async () => {
    if (!active) return;
    setLoading(true);
    try {
      const pendingPromise = workspaceService.listPendingInvitations();
      const invitationPromise = activeWorkspaceId && canManageInvitations
        ? workspaceService.listWorkspaceInvitations(activeWorkspaceId)
        : Promise.resolve({ invitations: [] });
      const suggestionPromise = activeWorkspaceId && canManageInvitations
        ? workspaceService.listInviteSuggestions(activeWorkspaceId)
        : Promise.resolve({ suggestions: [] });

      const [pendingResponse, invitationResponse, suggestionResponse] = await Promise.all([
        pendingPromise,
        invitationPromise,
        suggestionPromise,
      ]);

      setPendingForMe(pendingResponse.invitations || []);
      setWorkspaceInvitations(invitationResponse.invitations || []);
      setSuggestions((suggestionResponse.suggestions || []).slice(0, compact ? 3 : 6));
    } catch (error) {
      showToast({ tone: 'error', title: t('workspaces.addToWorkspace', 'Add to Workspace'), description: error.message || 'Unable to load workspace access.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, [activeWorkspaceId, canManageInvitations, active]);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!activeWorkspaceId || !canManageInvitations) return;

    setBusy('create');
    try {
      const response = await workspaceService.createInvitation(activeWorkspaceId, form);
      showToast({ tone: 'success', title: t('workspaces.createInvite', 'Add to Workspace'), description: response.invitee_email_hint || response.invitee_email || 'Invitation created.' });
      setForm({ email: '', role: 'member' });
      await loadData();
      onComplete?.();
    } catch (error) {
      showToast({ tone: 'error', title: t('workspaces.createInvite', 'Add to Workspace'), description: error.message || 'Unable to create invitation.' });
    } finally {
      setBusy('');
    }
  };

  const handleSuggestion = (suggestion) => {
    setForm((current) => ({ ...current, email: suggestion.email || '' }));
  };

  const handleAccept = async (invitationId) => {
    setBusy(`accept-${invitationId}`);
    try {
      const response = await workspaceService.acceptInvitation({ invitation_id: invitationId });
      await refreshWorkspaces();
      setActiveWorkspaceId(response.workspace_id || response.workspaceId);
      showToast({ tone: 'success', title: t('workspaces.invitationAccepted', 'Invitation accepted'), description: `${response.workspace_name || response.workspaceName} · ${formatWorkspaceRole(response.role)}` });
      await loadData();
      onComplete?.();
    } catch (error) {
      showToast({ tone: 'error', title: t('workspaces.invitationAccepted', 'Invitation accepted'), description: error.message || 'Unable to accept invitation.' });
    } finally {
      setBusy('');
    }
  };

  const handleDecline = async (invitationId) => {
    setBusy(`decline-${invitationId}`);
    try {
      await workspaceService.declineInvitation(invitationId);
      showToast({ tone: 'success', title: t('workspaces.invitationDeclined', 'Invitation declined') });
      await loadData();
      onComplete?.();
    } catch (error) {
      showToast({ tone: 'error', title: t('workspaces.invitationDeclined', 'Invitation declined'), description: error.message || 'Unable to decline invitation.' });
    } finally {
      setBusy('');
    }
  };

  const handleResend = async (invitationId) => {
    if (!activeWorkspaceId) return;
    setBusy(`resend-${invitationId}`);
    try {
      await workspaceService.resendInvitation(activeWorkspaceId, invitationId);
      showToast({ tone: 'success', title: t('workspaces.resendInvitation', 'Resend invitation') });
      await loadData();
      onComplete?.();
    } catch (error) {
      showToast({ tone: 'error', title: t('workspaces.resendInvitation', 'Resend invitation'), description: error.message || 'Unable to resend invitation.' });
    } finally {
      setBusy('');
    }
  };

  const handleRevoke = async (invitationId) => {
    if (!activeWorkspaceId) return;
    setBusy(`revoke-${invitationId}`);
    try {
      await workspaceService.revokeInvitation(activeWorkspaceId, invitationId);
      showToast({ tone: 'success', title: t('workspaces.revokeInvitation', 'Revoke invitation') });
      await loadData();
      onComplete?.();
    } catch (error) {
      showToast({ tone: 'error', title: t('workspaces.revokeInvitation', 'Revoke invitation'), description: error.message || 'Unable to revoke invitation.' });
    } finally {
      setBusy('');
    }
  };

  const pendingInvitations = useMemo(
    () => workspaceInvitations.filter((invite) => invite.status === 'pending'),
    [workspaceInvitations],
  );

  return (
    <div className={`workspace-access-panel ${compact ? 'is-compact' : ''}`.trim()}>
      <div className="workspace-access-copy">
        <strong>{t('workspaces.addToWorkspace', 'Add to Workspace')}</strong>
        <p>{t('workspaces.addToWorkspaceDescription', 'Invite teammates into the active workspace and manage pending outbound invitations from one compact panel.')}</p>
      </div>

      {canManageInvitations && activeWorkspaceId ? (
        <form className="workspace-access-form" onSubmit={handleCreate}>
          <label>
            <span>{t('workspaces.inviteeEmail', 'Invitee email')}</span>
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              placeholder="name@company.com"
              required
            />
          </label>
          <label>
            <span>{t('workspaces.role', 'Role')}</span>
            <select value={form.role} onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}>
              <option value="member">{t('workspaces.member', 'Member')}</option>
              <option value="admin">{t('workspaces.admin', 'Admin')}</option>
            </select>
          </label>
          <AppButton type="submit" disabled={busy === 'create'}>
            {busy === 'create' ? t('common.loading', 'Loading…') : t('workspaces.createInvite', 'Add to Workspace')}
          </AppButton>
        </form>
      ) : null}

      {canManageInvitations && suggestions.length ? (
        <div className="workspace-access-suggestions">
          <div className="workspace-access-section-head">
            <strong>Suggestions</strong>
            <StatusBadge tone="info">{suggestions.length}</StatusBadge>
          </div>
          <div className="workspace-access-chip-row">
            {suggestions.map((suggestion) => (
              <button type="button" key={`${suggestion.email}-${suggestion.reason}`} className="workspace-access-chip" onClick={() => handleSuggestion(suggestion)}>
                <span>{suggestion.name}</span>
                <small>{getSafeSecondaryText(suggestion, suggestion.email)}</small>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="workspace-access-grid">
        <section className="workspace-access-section">
          <div className="workspace-access-section-head">
            <strong>{t('workspaces.pendingInvitations', 'Pending invitations')}</strong>
            <StatusBadge tone={pendingInvitations.length ? 'warning' : 'neutral'}>{pendingInvitations.length}</StatusBadge>
          </div>
          {loading ? (
            <div className="workspace-access-empty">{t('common.loading', 'Loading…')}</div>
          ) : pendingInvitations.length ? (
            <div className="workspace-access-list">
              {pendingInvitations.map((invite) => (
                <article className="workspace-access-card" key={invite.id}>
                  <div>
                    <strong>{invite.invitee_name || invite.invitee_email_hint || invite.invitee_email}</strong>
                    <p>{formatWorkspaceRole(invite.role)} · {formatDate(invite.expires_at)}</p>
                  </div>
                  {canManageInvitations ? (
                    <div className="workspace-access-actions">
                      <button type="button" className="workspace-access-link" disabled={busy === `resend-${invite.id}`} onClick={() => handleResend(invite.id)}>
                        {busy === `resend-${invite.id}` ? t('common.loading', 'Loading…') : t('workspaces.resendInvitation', 'Resend invitation')}
                      </button>
                      <button type="button" className="workspace-access-link is-danger" disabled={busy === `revoke-${invite.id}`} onClick={() => handleRevoke(invite.id)}>
                        {busy === `revoke-${invite.id}` ? t('common.loading', 'Loading…') : t('workspaces.revokeInvitation', 'Revoke invitation')}
                      </button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          ) : (
            <EmptyState icon="✉️" eyebrow={t('notifications.title', 'Notifications')} title={t('workspaces.noPendingInvitations', 'No pending invitations.')} description={t('workspaces.outboundAccessDescription', 'Recent invitation actions also surface in Notifications. Manage outstanding invitations here only when needed.')} />
          )}
        </section>

        <section className="workspace-access-section">
          <div className="workspace-access-section-head">
            <strong>For me</strong>
            <StatusBadge tone={pendingForMe.length ? 'info' : 'neutral'}>{pendingForMe.length}</StatusBadge>
          </div>
          {loading ? (
            <div className="workspace-access-empty">{t('common.loading', 'Loading…')}</div>
          ) : pendingForMe.length ? (
            <div className="workspace-access-list">
              {pendingForMe.map((invite) => (
                <article className="workspace-access-card" key={invite.id}>
                  <div>
                    <strong>{invite.workspace_name}</strong>
                    <p>{invite.inviter?.name} · {formatWorkspaceRole(invite.role)}</p>
                    <small>{invite.invitee_email_hint || invite.invitee_email}</small>
                  </div>
                  <div className="workspace-access-actions">
                    <button type="button" className="workspace-access-link" disabled={busy === `accept-${invite.id}`} onClick={() => handleAccept(invite.id)}>
                      {busy === `accept-${invite.id}` ? t('common.loading', 'Loading…') : t('workspaces.invitationAccepted', 'Invitation accepted')}
                    </button>
                    <button type="button" className="workspace-access-link is-danger" disabled={busy === `decline-${invite.id}`} onClick={() => handleDecline(invite.id)}>
                      {busy === `decline-${invite.id}` ? t('common.loading', 'Loading…') : t('workspaces.invitationDeclined', 'Invitation declined')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState icon="🧩" eyebrow={activeWorkspace?.name || 'Workspace'} title={t('workspaces.oldInvitationRedirect', 'The old Invitations screen has been merged into Workspaces.')} description={t('workspaces.addToWorkspaceDescription', 'Invite teammates into the active workspace and manage pending outbound invitations from one compact panel.')} />
          )}
        </section>
      </div>
    </div>
  );
}
