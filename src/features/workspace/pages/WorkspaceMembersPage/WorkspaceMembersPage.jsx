import React, { useEffect, useMemo, useState } from 'react';
import AppShell from '../../../../shared/ui/AppShell/AppShell';
import SurfaceCard from '../../../../shared/ui/SurfaceCard/SurfaceCard';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import AppButton from '../../../../shared/ui/AppButton/AppButton';
import ModalFrame from '../../../../shared/ui/ModalFrame/ModalFrame';
import OverflowMenu from '../../../../shared/ui/OverflowMenu/OverflowMenu';
import InitialAvatar from '../../../../shared/ui/InitialAvatar/InitialAvatar';
import WorkspaceAccessPanel from '../../components/WorkspaceAccessPanel/WorkspaceAccessPanel';
import { useWorkspace } from '../../../../app/providers/WorkspaceProvider';
import { useRealtime } from '../../../../app/providers/RealtimeProvider';
import { useToast } from '../../../../shared/ui/ToastProvider/ToastProvider';
import { useConfirmDialog } from '../../../../shared/ui/ConfirmDialogProvider/ConfirmDialogProvider';
import { useLanguage } from '../../../../app/providers/LanguageProvider';
import { workspaceService } from '../../../../shared/lib/services';
import { formatDate, formatWorkspaceRole, getSafeSecondaryText, resolveApiAssetUrl } from '../../../../shared/lib/formatters';
import './WorkspaceMembersPage.css';

export default function WorkspaceMembersPage() {
  const { activeWorkspace, activeWorkspaceId } = useWorkspace();
  const { isUserOnline } = useRealtime();
  const { showToast } = useToast();
  const { confirm } = useConfirmDialog();
  const { t } = useLanguage();
  const [members, setMembers] = useState([]);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [accessOpen, setAccessOpen] = useState(false);

  const canManageRoles = activeWorkspace?.role === 'owner';

  const summary = useMemo(() => ({
    total: members.length,
    owners: members.filter((member) => member.role === 'owner').length,
    admins: members.filter((member) => member.role === 'admin').length,
    standardMembers: members.filter((member) => member.role === 'member').length,
  }), [members]);

  const loadMembers = async () => {
    if (!activeWorkspaceId) {
      setMembers([]);
      return;
    }

    try {
      const response = await workspaceService.listMembers(activeWorkspaceId);
      setMembers(response.members || []);
      setMessage('');
    } catch (error) {
      setMessage(error.message || 'Unable to load members.');
      showToast({ tone: 'error', title: t('members.title', 'Members'), description: error.message || 'Unable to load members.' });
    }
  };

  useEffect(() => {
    loadMembers().catch(() => {});
  }, [activeWorkspaceId]);

  const handleRoleChange = async (memberId, role) => {
    setBusy(`role-${memberId}`);
    try {
      await workspaceService.updateMemberRole(activeWorkspaceId, memberId, role);
      await loadMembers();
      showToast({ tone: 'success', title: 'Member role updated' });
    } catch (error) {
      showToast({ tone: 'error', title: 'Unable to update role', description: error.message || 'Please try again.' });
    } finally {
      setBusy('');
    }
  };

  const handleRemoveMember = async (member) => {
    const confirmed = await confirm({
      title: 'Remove member?',
      description: `Remove ${member.name} from ${activeWorkspace?.name || 'this workspace'}?`,
      confirmLabel: 'Remove member',
      tone: 'danger',
    });
    if (!confirmed) return;

    setBusy(`remove-${member.id}`);
    try {
      await workspaceService.removeMember(activeWorkspaceId, member.id);
      await loadMembers();
      showToast({ tone: 'success', title: 'Member removed' });
    } catch (error) {
      showToast({ tone: 'error', title: 'Unable to remove member', description: error.message || 'Please try again.' });
    } finally {
      setBusy('');
    }
  };

  const handleTransferOwnership = async (member) => {
    const confirmed = await confirm({
      title: 'Transfer ownership?',
      description: `${member.name} will become the new workspace owner.`,
      confirmLabel: 'Transfer ownership',
      tone: 'warning',
    });
    if (!confirmed) return;

    setBusy(`owner-${member.id}`);
    try {
      await workspaceService.transferOwnership(activeWorkspaceId, member.id);
      await loadMembers();
      showToast({ tone: 'success', title: 'Ownership transferred' });
    } catch (error) {
      showToast({ tone: 'error', title: 'Unable to transfer ownership', description: error.message || 'Please try again.' });
    } finally {
      setBusy('');
    }
  };

  if (!activeWorkspace) {
    return (
      <AppShell title={t('members.title', 'Members')} subtitle={t('members.noWorkspaceTitle', 'Choose a workspace first')}>
        <EmptyState icon="👥" eyebrow={t('members.title', 'Members')} title={t('members.noWorkspaceTitle', 'Choose a workspace first')} description={t('members.noWorkspaceDescription', 'Membership management needs an active workspace context. Use the workspace hub to choose or create one.')} />
      </AppShell>
    );
  }

  return (
    <AppShell
      title={t('members.title', 'Members')}
      subtitle={t('members.subtitle', 'Review role-based workspace membership and online availability without mixing in social connection UI.')}
      helpText={t('members.subtitle', 'Review role-based workspace membership and online availability without mixing in social connection UI.')}
      actions={(
        <>
          <AppButton type="button" onClick={() => setAccessOpen(true)}>{t('members.openWorkspaceAccess', 'Open Add to Workspace')}</AppButton>
          <OverflowMenu
            title={t('members.memberActions', 'Member actions')}
            description={t('workspaces.workspaceActionsDescription', 'Workspace settings and Add to Workspace are grouped under the ellipsis menu to keep plus for create only.')}
            items={[
              {
                label: t('members.openWorkspaceAccess', 'Open Add to Workspace'),
                description: 'Invite or manage workspace access from one focused panel.',
                onSelect: () => setAccessOpen(true),
              },
            ]}
          />
        </>
      )}
    >
      {message ? (
        <div className="ui-alert ui-alert-info">
          <span className="ui-status-dot" aria-hidden="true" />
          <div>
            <strong>{t('members.title', 'Members')}</strong>
            <p>{message}</p>
          </div>
        </div>
      ) : null}

      <div className="members-summary-grid">
        {[
          ['totalMembers', summary.total, 'info'],
          ['owners', summary.owners, 'warning'],
          ['admins', summary.admins, 'neutral'],
          ['standardMembers', summary.standardMembers, 'success'],
        ].map(([key, value, tone]) => (
          <SurfaceCard key={key} title={t(`members.${key}`, key)} actions={<StatusBadge tone={tone}>{value}</StatusBadge>}>
            <div className="members-summary-value">{value}</div>
          </SurfaceCard>
        ))}
      </div>

      <SurfaceCard title={t('members.workspaceMembers', 'Workspace members')}>
        {members.length ? (
          <div className="members-list">
            {members.map((member) => {
              const online = isUserOnline(member.id);
              const avatarUrl = resolveApiAssetUrl(member.avatar_url || member.avatarUrl);
              return (
                <article className="member-card" key={member.id}>
                  <div className="member-main">
                    <InitialAvatar name={member.name} src={avatarUrl} size="lg" online={online} />
                    <div>
                      <div className="member-topline">
                        <strong>{member.name}</strong>
                        <StatusBadge tone={member.role === 'owner' ? 'info' : member.role === 'admin' ? 'warning' : 'neutral'}>{formatWorkspaceRole(member.role)}</StatusBadge>
                      </div>
                      <p>{getSafeSecondaryText(member, 'Workspace member')}</p>
                      <small>{online ? t('members.onlineNow', 'Online now') : `${t('members.memberSince', 'Joined')} ${formatDate(member.joined_at || member.joinedAt)}`}</small>
                    </div>
                  </div>
                  <div className="member-actions">
                    {canManageRoles && member.role !== 'owner' ? (
                      <label className="members-role-field">
                        <span>{t('members.role', 'Role')}</span>
                        <select value={member.role} disabled={busy === `role-${member.id}`} onChange={(event) => handleRoleChange(member.id, event.target.value)}>
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </select>
                      </label>
                    ) : null}
                    {canManageRoles && member.role !== 'owner' ? (
                      <button type="button" className="member-secondary-btn" disabled={busy === `owner-${member.id}`} onClick={() => handleTransferOwnership(member)}>
                        {t('members.transferOwnership', 'Transfer ownership')}
                      </button>
                    ) : null}
                    {(activeWorkspace.role === 'owner' || activeWorkspace.role === 'admin') && member.role !== 'owner' ? (
                      <button type="button" className="member-danger-btn" disabled={busy === `remove-${member.id}`} onClick={() => handleRemoveMember(member)}>
                        {t('members.removeMember', 'Remove member')}
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState icon="👥" eyebrow={activeWorkspace.name} title={t('members.workspaceMembers', 'Workspace members')} description={t('workspaces.addToWorkspaceDescription', 'Invite teammates into the active workspace and manage pending outbound invitations from one compact panel.')} action={<AppButton type="button" onClick={() => setAccessOpen(true)}>{t('members.openWorkspaceAccess', 'Open Add to Workspace')}</AppButton>} />
        )}
      </SurfaceCard>

      <ModalFrame open={accessOpen} onClose={() => setAccessOpen(false)} title={t('workspaces.addToWorkspace', 'Add to Workspace')} description={t('workspaces.addToWorkspaceDescription', 'Invite teammates into the active workspace and manage pending outbound invitations from one compact panel.')} size="xl">
        <WorkspaceAccessPanel onComplete={() => loadMembers().catch(() => {})} />
      </ModalFrame>
    </AppShell>
  );
}
