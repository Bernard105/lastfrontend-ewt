import React, { useEffect, useMemo, useState } from 'react';
import ModalFrame from '../../../../shared/ui/ModalFrame/ModalFrame';
import InitialAvatar from '../../../../shared/ui/InitialAvatar/InitialAvatar';
import AppButton from '../../../../shared/ui/AppButton/AppButton';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import { friendService } from '../../../../shared/lib/services';
import { useRealtime } from '../../../../app/providers/RealtimeProvider';
import { useToast } from '../../../../shared/ui/ToastProvider/ToastProvider';
import { useLanguage } from '../../../../app/providers/LanguageProvider';
import { formatPublicUserId, getSafeSecondaryText, resolveApiAssetUrl } from '../../../../shared/lib/formatters';
import './ConnectionsPanel.css';

const EMPTY_SOCIAL = {
  friends: [],
  pending_incoming: [],
  pending_outgoing: [],
  suggestions: [],
};

function normalizeCode(value) {
  return String(value || '').trim().replace(/^@+/, '');
}

function relationshipTone(value) {
  if (value === 'friend') return 'success';
  if (String(value || '').includes('pending')) return 'warning';
  return 'neutral';
}

export default function ConnectionsPanel({ open, onClose }) {
  const { showToast } = useToast();
  const { t } = useLanguage();
  const {
    socialVersion,
    bumpSocialVersion,
    openChatWithUser,
    isUserOnline,
  } = useRealtime();

  const [social, setSocial] = useState(EMPTY_SOCIAL);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');
  const [userCode, setUserCode] = useState('');

  const socialSummary = useMemo(() => ({
    friends: social.friends.length,
    incoming: social.pending_incoming.length,
    outgoing: social.pending_outgoing.length,
  }), [social]);

  const loadSocial = async () => {
    setLoading(true);
    try {
      const response = await friendService.list();
      setSocial({
        friends: response.friends || [],
        pending_incoming: response.pending_incoming || [],
        pending_outgoing: response.pending_outgoing || [],
        suggestions: response.suggestions || [],
      });
    } catch (error) {
      showToast({ tone: 'error', title: t('connections.title', 'Connections'), description: error.message || 'Unable to load connections.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    loadSocial().catch(() => {});
  }, [open, socialVersion]);

  const handleAddFriend = async (event) => {
    event.preventDefault();
    const normalizedCode = normalizeCode(userCode);
    if (!normalizedCode) return;

    setBusy('search');
    try {
      const response = await friendService.search(normalizedCode);
      const exact = (response.results || []).find((entry) => {
        const publicId = normalizeCode(entry?.user?.public_user_id);
        return publicId && publicId.toLowerCase() === normalizedCode.toLowerCase();
      }) || response.results?.[0];

      if (!exact?.user?.id) {
        showToast({ tone: 'error', title: t('connections.title', 'Connections'), description: t('connections.userNotFound', 'No user found for that code.') });
        return;
      }

      if (exact.relationship === 'friend') {
        showToast({ tone: 'info', title: t('connections.title', 'Connections'), description: t('connections.alreadyConnected', 'You are already connected with this user.') });
        return;
      }

      if (String(exact.relationship || '').includes('pending')) {
        showToast({ tone: 'info', title: t('connections.title', 'Connections'), description: t('connections.requestPending', 'A connection request is already pending.') });
        return;
      }

      await friendService.sendRequest(exact.user.id);
      setUserCode('');
      bumpSocialVersion();
      await loadSocial();
      showToast({ tone: 'success', title: t('connections.title', 'Connections'), description: t('connections.requestSent', 'Connection request sent.') });
    } catch (error) {
      showToast({ tone: 'error', title: t('connections.title', 'Connections'), description: error.message || 'Unable to send request.' });
    } finally {
      setBusy('');
    }
  };

  const handleAccept = async (requestId) => {
    setBusy(`accept-${requestId}`);
    try {
      await friendService.acceptRequest(requestId);
      bumpSocialVersion();
      await loadSocial();
      showToast({ tone: 'success', title: t('connections.title', 'Connections'), description: t('connections.accept', 'Accept') });
    } catch (error) {
      showToast({ tone: 'error', title: t('connections.title', 'Connections'), description: error.message || 'Unable to accept request.' });
    } finally {
      setBusy('');
    }
  };

  const handleDecline = async (requestId) => {
    setBusy(`decline-${requestId}`);
    try {
      await friendService.declineRequest(requestId);
      bumpSocialVersion();
      await loadSocial();
      showToast({ tone: 'success', title: t('connections.title', 'Connections'), description: t('connections.decline', 'Decline') });
    } catch (error) {
      showToast({ tone: 'error', title: t('connections.title', 'Connections'), description: error.message || 'Unable to decline request.' });
    } finally {
      setBusy('');
    }
  };

  const handleCancel = async (requestId) => {
    setBusy(`cancel-${requestId}`);
    try {
      await friendService.cancelRequest(requestId);
      bumpSocialVersion();
      await loadSocial();
      showToast({ tone: 'success', title: t('connections.title', 'Connections'), description: t('connections.cancelRequest', 'Cancel request') });
    } catch (error) {
      showToast({ tone: 'error', title: t('connections.title', 'Connections'), description: error.message || 'Unable to cancel request.' });
    } finally {
      setBusy('');
    }
  };

  return (
    <ModalFrame
      open={open}
      onClose={onClose}
      title={t('connections.title', 'Connections')}
      description={t('connections.description', 'Add a teammate by user code, handle connection requests, and jump into chat from one simple panel.')}
      variant="drawer"
      size="lg"
      bodyClassName="connections-panel-body"
    >
      <div className="connections-summary-row">
        <StatusBadge tone="success">{socialSummary.friends} {t('connections.connectedFriends', 'Friends')}</StatusBadge>
        <StatusBadge tone={socialSummary.incoming ? 'warning' : 'neutral'}>{socialSummary.incoming} {t('connections.incomingRequests', 'Incoming requests')}</StatusBadge>
        <StatusBadge tone={socialSummary.outgoing ? 'info' : 'neutral'}>{socialSummary.outgoing} {t('connections.outgoingRequests', 'Outgoing requests')}</StatusBadge>
      </div>

      <form className="connections-add-form" onSubmit={handleAddFriend}>
        <label>
          <span>{t('connections.userCode', 'User code')}</span>
          <input
            value={userCode}
            onChange={(event) => setUserCode(event.target.value)}
            placeholder={t('connections.userCodePlaceholder', 'Enter teammate user code, for example @devteam')}
          />
        </label>
        <AppButton type="submit" disabled={busy === 'search'}>
          {busy === 'search' ? t('connections.addFriendLoading', 'Finding user…') : t('connections.addFriend', 'Add Friend')}
        </AppButton>
      </form>

      <div className="connections-section-stack">
        <section className="connections-section">
          <div className="connections-section-head">
            <strong>{t('connections.incomingRequests', 'Incoming requests')}</strong>
            <StatusBadge tone={social.pending_incoming.length ? 'warning' : 'neutral'}>{social.pending_incoming.length}</StatusBadge>
          </div>
          {loading ? <div className="connections-empty-inline">{t('common.loading', 'Loading…')}</div> : null}
          {!loading && social.pending_incoming.length === 0 ? <div className="connections-empty-inline">{t('connections.noIncoming', 'No incoming requests.')}</div> : null}
          {social.pending_incoming.map((request) => (
            <article className="connections-card" key={request.id}>
              <div className="connections-person-main">
                <InitialAvatar
                  name={request.user.name}
                  src={resolveApiAssetUrl(request.user.avatar_url)}
                  online={isUserOnline(request.user.id) || request.user.is_online}
                />
                <div>
                  <strong>{request.user.name}</strong>
                  <p>{getSafeSecondaryText(request.user, formatPublicUserId(request.user.public_user_id))}</p>
                </div>
              </div>
              <div className="connections-card-actions">
                <AppButton type="button" onClick={() => handleAccept(request.id)} disabled={busy === `accept-${request.id}`}>{t('connections.accept', 'Accept')}</AppButton>
                <AppButton type="button" variant="ghost" onClick={() => handleDecline(request.id)} disabled={busy === `decline-${request.id}`}>{t('connections.decline', 'Decline')}</AppButton>
              </div>
            </article>
          ))}
        </section>

        <section className="connections-section">
          <div className="connections-section-head">
            <strong>{t('connections.connectedFriends', 'Friends')}</strong>
            <StatusBadge tone={social.friends.length ? 'success' : 'neutral'}>{social.friends.length}</StatusBadge>
          </div>
          {!loading && social.friends.length === 0 ? (
            <EmptyState
              icon="⟷"
              eyebrow={t('connections.onlyHeaderNote', 'Connections now live in the header to keep the profile page cleaner.')}
              title={t('connections.connectedFriends', 'Friends')}
              description={t('connections.noFriends', 'No friends yet. Add a teammate by user code to start chatting.')}
            />
          ) : null}
          {social.friends.map((friend) => (
            <article className="connections-card" key={friend.id}>
              <div className="connections-person-main">
                <InitialAvatar
                  name={friend.name}
                  src={resolveApiAssetUrl(friend.avatar_url)}
                  online={isUserOnline(friend.id) || friend.is_online}
                />
                <div>
                  <strong>{friend.name}</strong>
                  <p>{getSafeSecondaryText(friend, formatPublicUserId(friend.public_user_id))}</p>
                  <small>{isUserOnline(friend.id) || friend.is_online ? t('common.online', 'Online') : t('common.offline', 'Offline')}</small>
                </div>
              </div>
              <div className="connections-card-actions">
                <AppButton
                  type="button"
                  variant="ghost"
                  onClick={() => openChatWithUser({ ...friend, is_online: isUserOnline(friend.id) || friend.is_online }).catch(() => {})}
                >
                  {t('connections.openChat', 'Chat')}
                </AppButton>
              </div>
            </article>
          ))}
        </section>

        <section className="connections-section">
          <div className="connections-section-head">
            <strong>{t('connections.outgoingRequests', 'Outgoing requests')}</strong>
            <StatusBadge tone={social.pending_outgoing.length ? 'info' : 'neutral'}>{social.pending_outgoing.length}</StatusBadge>
          </div>
          {!loading && social.pending_outgoing.length === 0 ? <div className="connections-empty-inline">{t('connections.noOutgoing', 'No outgoing requests.')}</div> : null}
          {social.pending_outgoing.map((request) => (
            <article className="connections-card" key={request.id}>
              <div className="connections-person-main">
                <InitialAvatar
                  name={request.user.name}
                  src={resolveApiAssetUrl(request.user.avatar_url)}
                  online={isUserOnline(request.user.id) || request.user.is_online}
                />
                <div>
                  <strong>{request.user.name}</strong>
                  <p>{getSafeSecondaryText(request.user, formatPublicUserId(request.user.public_user_id))}</p>
                </div>
              </div>
              <div className="connections-card-actions">
                <AppButton type="button" variant="ghost" onClick={() => handleCancel(request.id)} disabled={busy === `cancel-${request.id}`}>
                  {t('connections.cancelRequest', 'Cancel request')}
                </AppButton>
              </div>
            </article>
          ))}
        </section>
      </div>
    </ModalFrame>
  );
}
