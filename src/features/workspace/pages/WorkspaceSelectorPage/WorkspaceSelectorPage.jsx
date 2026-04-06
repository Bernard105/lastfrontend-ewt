import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AppShell from '../../../../shared/ui/AppShell/AppShell';
import SurfaceCard from '../../../../shared/ui/SurfaceCard/SurfaceCard';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import AppButton from '../../../../shared/ui/AppButton/AppButton';
import ModalFrame from '../../../../shared/ui/ModalFrame/ModalFrame';
import ActionLauncher from '../../../../shared/ui/ActionLauncher/ActionLauncher';
import OverflowMenu from '../../../../shared/ui/OverflowMenu/OverflowMenu';
import WorkspaceAccessPanel from '../../components/WorkspaceAccessPanel/WorkspaceAccessPanel';
import { useWorkspace } from '../../../../app/providers/WorkspaceProvider';
import { useToast } from '../../../../shared/ui/ToastProvider/ToastProvider';
import { useConfirmDialog } from '../../../../shared/ui/ConfirmDialogProvider/ConfirmDialogProvider';
import { useLanguage } from '../../../../app/providers/LanguageProvider';
import { ROUTES } from '../../../../app/router/routes';
import './WorkspaceSelectorPage.css';

const INDUSTRIES = [
  'Technology & SaaS',
  'Financial Services',
  'Healthcare',
  'Education',
  'Retail & E-commerce',
  'Manufacturing',
  'Professional Services',
  'Other',
];

const EMPTY_WORKSPACE_FORM = {
  name: '',
  domain_namespace: '',
  industry_vertical: 'Technology & SaaS',
  workspace_logo_data: '',
};

export default function WorkspaceSelectorPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const { confirm } = useConfirmDialog();
  const {
    workspaces,
    activeWorkspace,
    activeWorkspaceId,
    setActiveWorkspaceId,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    refreshWorkspaces,
    loading,
    error,
  } = useWorkspace();

  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [createForm, setCreateForm] = useState(EMPTY_WORKSPACE_FORM);
  const [settingsForm, setSettingsForm] = useState(EMPTY_WORKSPACE_FORM);
  const [workspaceModal, setWorkspaceModal] = useState('');


  useEffect(() => {
    const panel = searchParams.get('panel');
    if (panel === 'access') {
      setWorkspaceModal('access');
      const next = new URLSearchParams(searchParams);
      next.delete('panel');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (!activeWorkspace) {
      setSettingsForm(EMPTY_WORKSPACE_FORM);
      return;
    }

    setSettingsForm({
      name: activeWorkspace.name || '',
      domain_namespace: activeWorkspace.domain_namespace || '',
      industry_vertical: activeWorkspace.industry_vertical || 'Technology & SaaS',
      workspace_logo_data: activeWorkspace.workspace_logo_data || '',
    });
  }, [activeWorkspace]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setBusy('create');
    try {
      const created = await createWorkspace({
        name: createForm.name,
        domain_namespace: createForm.domain_namespace || null,
        industry_vertical: createForm.industry_vertical || null,
        workspace_logo_data: createForm.workspace_logo_data || null,
      });
      setCreateForm(EMPTY_WORKSPACE_FORM);
      setWorkspaceModal('');
      setNotice(`${created.name} ready.`);
      showToast({ tone: 'success', title: t('workspaces.createWorkspace', 'Create Workspace'), description: created.name });
      navigate(ROUTES.dashboard);
    } catch (createError) {
      const message = createError.message || 'Unable to create workspace';
      setNotice(message);
      showToast({ tone: 'error', title: t('workspaces.createWorkspace', 'Create Workspace'), description: message });
    } finally {
      setBusy('');
    }
  };

  const handleSaveWorkspace = async (event) => {
    event.preventDefault();
    if (!activeWorkspaceId) return;

    setBusy('save-workspace');
    try {
      await updateWorkspace(activeWorkspaceId, {
        name: settingsForm.name,
        domain_namespace: settingsForm.domain_namespace || null,
        industry_vertical: settingsForm.industry_vertical || null,
        workspace_logo_data: settingsForm.workspace_logo_data || null,
      });
      await refreshWorkspaces();
      setWorkspaceModal('');
      setNotice('Workspace updated.');
      showToast({ tone: 'success', title: t('workspaces.workspaceSettings', 'Workspace settings') });
    } catch (saveError) {
      const message = saveError.message || 'Unable to update workspace';
      setNotice(message);
      showToast({ tone: 'error', title: t('workspaces.workspaceSettings', 'Workspace settings'), description: message });
    } finally {
      setBusy('');
    }
  };

  const handleDeleteWorkspace = async () => {
    if (!activeWorkspaceId) return;
    const confirmed = await confirm({
      title: 'Delete workspace?',
      description: `This will permanently remove “${activeWorkspace?.name || 'the current workspace'}”.`,
      confirmLabel: 'Delete workspace',
      tone: 'danger',
    });
    if (!confirmed) return;

    setBusy('delete-workspace');
    try {
      await deleteWorkspace(activeWorkspaceId);
      setWorkspaceModal('');
      setNotice('Workspace deleted.');
      showToast({ tone: 'success', title: 'Workspace deleted' });
    } catch (deleteError) {
      const message = deleteError.message || 'Unable to delete workspace';
      setNotice(message);
      showToast({ tone: 'error', title: 'Delete failed', description: message });
    } finally {
      setBusy('');
    }
  };

  const workspaceMenuItems = useMemo(() => ([
    {
      label: t('workspaces.workspaceSettings', 'Workspace settings'),
      description: 'Update the active workspace name, namespace, industry, and logo.',
      onSelect: () => setWorkspaceModal('settings'),
      disabled: !activeWorkspaceId,
    },
    {
      label: t('workspaces.addToWorkspace', 'Add to Workspace'),
      description: 'Invite teammates and manage pending workspace access.',
      onSelect: () => setWorkspaceModal('access'),
      disabled: !activeWorkspaceId,
    },
  ]), [activeWorkspaceId, t]);

  return (
    <AppShell
      title={t('workspaces.title', 'Workspaces')}
      subtitle={t('workspaces.subtitle', 'Choose the workspace you want to operate in, then keep settings and access tools tucked under one compact menu.')}
      helpText={t('workspaces.workspaceActionsDescription', 'Create stays on the floating plus button. Extra workspace tools stay in the ellipsis menu.')}
      actions={(
        <OverflowMenu
          title={t('workspaces.workspaceActions', 'Workspace actions')}
          description={t('workspaces.workspaceActionsDescription', 'Workspace settings and Add to Workspace stay grouped under the ellipsis menu so the page remains clean.')}
          items={workspaceMenuItems}
        />
      )}
    >
      <SurfaceCard title={t('workspaces.yourWorkspaces', 'Your workspaces')} className="workspace-card-list-shell">
        {loading ? (
          <div className="workspace-grid workspace-grid-loading">
            {Array.from({ length: 3 }).map((_, index) => <div key={index} className="workspace-card-skeleton" />)}
          </div>
        ) : workspaces.length ? (
          <div className="workspace-grid">
            {workspaces.map((workspace) => (
              <article key={workspace.id} className={`workspace-card ${workspace.id === activeWorkspaceId ? 'is-active' : ''}`.trim()}>
                <button type="button" className="workspace-card-main" onClick={() => setActiveWorkspaceId(workspace.id)}>
                  <div className="workspace-card-top">
                    <strong>{workspace.name}</strong>
                    <StatusBadge tone={workspace.id === activeWorkspaceId ? 'info' : 'neutral'}>{workspace.role}</StatusBadge>
                  </div>
                  <p>{workspace.domain_namespace || 'No namespace yet'}</p>
                  <div className="workspace-card-meta">
                    <span>{workspace.industry_vertical || 'General'}</span>
                    {workspace.id === activeWorkspaceId ? <span>{t('workspaces.activeWorkspace', 'Active workspace')}</span> : null}
                  </div>
                </button>
                <div className="workspace-card-actions">
                  <AppButton type="button" variant="ghost" onClick={() => { setActiveWorkspaceId(workspace.id); navigate(ROUTES.dashboard); }}>
                    {t('workspaces.continueToWorkspace', 'Continue')}
                  </AppButton>
                  {workspace.id === activeWorkspaceId ? (
                    <button type="button" className="workspace-secondary-link" onClick={() => setWorkspaceModal('settings')}>
                      {t('workspaces.workspaceSettings', 'Workspace settings')}
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="🧭"
            eyebrow={t('workspaces.title', 'Workspaces')}
            title={t('workspaces.noWorkspaces', 'Create your first workspace to start collaborating.')}
            description={t('workspaces.createWorkspaceDescription', 'Set up a new workspace with the essential details only.')}
            action={<AppButton type="button" onClick={() => setWorkspaceModal('create')}>{t('workspaces.createWorkspace', 'Create Workspace')}</AppButton>}
          />
        )}
      </SurfaceCard>

      <ActionLauncher
        appearance="create"
        variant="floating"
        buttonLabel={t('workspaces.createWorkspace', 'Create Workspace')}
        onClick={() => setWorkspaceModal('create')}
      />

      <ModalFrame
        open={workspaceModal === 'create'}
        onClose={() => setWorkspaceModal('')}
        title={t('workspaces.createWorkspace', 'Create Workspace')}
        description={t('workspaces.createWorkspaceDescription', 'Set up a new workspace with the essential details only.')}
        size="xl"
        className="workspace-create-modal"
      >
        <form className="workspace-form-grid" onSubmit={handleCreate}>
          <label>
            <span>Name</span>
            <input required value={createForm.name} onChange={(event) => setCreateForm((current) => ({ ...current, name: event.target.value }))} />
          </label>
          <label>
            <span>Namespace</span>
            <input value={createForm.domain_namespace} onChange={(event) => setCreateForm((current) => ({ ...current, domain_namespace: event.target.value }))} placeholder="team-ops" />
          </label>
          <label>
            <span>Industry</span>
            <select value={createForm.industry_vertical} onChange={(event) => setCreateForm((current) => ({ ...current, industry_vertical: event.target.value }))}>
              {INDUSTRIES.map((industry) => <option key={industry} value={industry}>{industry}</option>)}
            </select>
          </label>
          <label className="workspace-form-wide">
            <span>Workspace logo</span>
            <input value={createForm.workspace_logo_data} onChange={(event) => setCreateForm((current) => ({ ...current, workspace_logo_data: event.target.value }))} placeholder="https://... or data:image/..." />
          </label>
          <div className="workspace-form-actions workspace-form-wide">
            <AppButton type="button" variant="ghost" onClick={() => setWorkspaceModal('')} disabled={busy === 'create'}>{t('common.cancel', 'Cancel')}</AppButton>
            <AppButton type="submit" disabled={busy === 'create'}>{busy === 'create' ? t('common.loading', 'Loading…') : t('workspaces.createWorkspace', 'Create Workspace')}</AppButton>
          </div>
        </form>
      </ModalFrame>

      <ModalFrame
        open={workspaceModal === 'settings'}
        onClose={() => setWorkspaceModal('')}
        title={t('workspaces.workspaceSettings', 'Workspace settings')}
        description={t('workspaces.workspaceActionsDescription', 'Workspace settings and Add to Workspace are grouped under the ellipsis menu to keep plus for create only.')}
        size="xl"
        className="workspace-create-modal"
      >
        {activeWorkspace ? (
          <form className="workspace-form-grid" onSubmit={handleSaveWorkspace}>
            <label>
              <span>Name</span>
              <input required value={settingsForm.name} onChange={(event) => setSettingsForm((current) => ({ ...current, name: event.target.value }))} />
            </label>
            <label>
              <span>Namespace</span>
              <input value={settingsForm.domain_namespace} onChange={(event) => setSettingsForm((current) => ({ ...current, domain_namespace: event.target.value }))} />
            </label>
            <label>
              <span>Industry</span>
              <select value={settingsForm.industry_vertical} onChange={(event) => setSettingsForm((current) => ({ ...current, industry_vertical: event.target.value }))}>
                {INDUSTRIES.map((industry) => <option key={industry} value={industry}>{industry}</option>)}
              </select>
            </label>
            <label className="workspace-form-wide">
              <span>Workspace logo</span>
              <input value={settingsForm.workspace_logo_data} onChange={(event) => setSettingsForm((current) => ({ ...current, workspace_logo_data: event.target.value }))} />
            </label>
            <div className="workspace-form-actions workspace-form-wide">
              <AppButton type="button" variant="ghost" onClick={() => setWorkspaceModal('access')}>{t('workspaces.addToWorkspace', 'Add to Workspace')}</AppButton>
              {activeWorkspace.role === 'owner' ? (
                <button type="button" className="workspace-danger-btn" onClick={handleDeleteWorkspace} disabled={busy === 'delete-workspace'}>Delete workspace</button>
              ) : null}
              <AppButton type="submit" disabled={busy === 'save-workspace'}>{busy === 'save-workspace' ? t('common.loading', 'Loading…') : t('common.save', 'Save')}</AppButton>
            </div>
          </form>
        ) : null}
      </ModalFrame>

      <ModalFrame
        open={workspaceModal === 'access'}
        onClose={() => setWorkspaceModal('')}
        title={t('workspaces.addToWorkspace', 'Add to Workspace')}
        description={t('workspaces.addToWorkspaceDescription', 'Invite teammates into the active workspace and manage pending outbound invitations from one compact panel.')}
        size="xl"
        className="workspace-create-modal"
      >
        <WorkspaceAccessPanel onComplete={() => refreshWorkspaces().catch(() => {})} />
      </ModalFrame>
    </AppShell>
  );
}
