import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRealtime } from '../../../../app/providers/RealtimeProvider';
import { friendService } from '../../../../shared/lib/services';
import { useToast } from '../../../../shared/ui/ToastProvider/ToastProvider';
import { useLanguage } from '../../../../app/providers/LanguageProvider';
import InitialAvatar from '../../../../shared/ui/InitialAvatar/InitialAvatar';
import StatusBadge from '../../../../shared/ui/StatusBadge/StatusBadge';
import { classNames, formatRelativeTime, resolveApiAssetUrl } from '../../../../shared/lib/formatters';
import './NotificationCenter.css';

function notificationTone(type) {
  switch (type) {
    case 'emergency':
      return 'danger';
    case 'task_deadline':
      return 'warning';
    case 'friend_request':
    case 'friend_request_accepted':
      return 'info';
    case 'chat_message':
      return 'success';
    case 'workspace_invitation_created':
    case 'workspace_invitation_resent':
      return 'info';
    case 'workspace_invitation_revoked':
      return 'warning';
    default:
      return 'neutral';
  }
}

function notificationTypeLabel(type) {
  const labels = {
    task_deadline: 'Deadline',
    emergency: 'Emergency',
    support_request: 'Support',
    friend_request: 'Connection request',
    friend_request_accepted: 'Connection accepted',
    chat_message: 'Message',
    workspace_invitation_created: 'Workspace access',
    workspace_invitation_resent: 'Workspace access',
    workspace_invitation_revoked: 'Workspace access',
  };
  return labels[type] || 'Update';
}

export default function NotificationCenter() {
  const {
    notifications,
    unreadCount,
    notificationsLoading,
    notificationFilter,
    setNotificationFilter,
    refreshNotifications,
    markNotificationsRead,
    openNotification,
    bumpSocialVersion,
    refreshConversations,
  } = useRealtime();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState('');
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    return () => window.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      refreshNotifications().catch(() => {});
    }
  }, [open, notificationFilter, refreshNotifications]);

  const notificationCountLabel = useMemo(() => {
    if (unreadCount <= 0) return '';
    if (unreadCount > 99) return '99+';
    return String(unreadCount);
  }, [unreadCount]);

  const handleAcceptRequest = async (event, notification) => {
    event.stopPropagation();
    const requestId = Number(notification?.data?.request_id || 0);
    if (!requestId) return;

    setBusyId(`accept-${requestId}`);
    try {
      await friendService.acceptRequest(requestId);
      await markNotificationsRead([notification.id]);
      bumpSocialVersion();
      refreshNotifications().catch(() => {});
      refreshConversations().catch(() => {});
      showToast({ tone: 'success', title: 'Connection request accepted' });
    } catch (error) {
      showToast({ tone: 'error', title: 'Unable to accept request', description: error.message || 'Please try again.' });
    } finally {
      setBusyId('');
    }
  };

  const handleDeclineRequest = async (event, notification) => {
    event.stopPropagation();
    const requestId = Number(notification?.data?.request_id || 0);
    if (!requestId) return;

    setBusyId(`decline-${requestId}`);
    try {
      await friendService.declineRequest(requestId);
      await markNotificationsRead([notification.id]);
      bumpSocialVersion();
      refreshNotifications().catch(() => {});
      showToast({ tone: 'success', title: 'Connection request declined' });
    } catch (error) {
      showToast({ tone: 'error', title: 'Unable to decline request', description: error.message || 'Please try again.' });
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="notification-center" ref={rootRef}>
      <button
        type="button"
        className={classNames('suite-icon-btn', open && 'is-active')}
        onClick={() => setOpen((current) => !current)}
        aria-label="Open notifications"
      >
        <svg className="notification-trigger-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 4.5a4.5 4.5 0 0 0-4.5 4.5v2.02c0 .74-.22 1.47-.62 2.09L5.6 15.1a1.25 1.25 0 0 0 1.05 1.9h10.7a1.25 1.25 0 0 0 1.05-1.9l-1.28-1.99a3.84 3.84 0 0 1-.62-2.09V9A4.5 4.5 0 0 0 12 4.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9.75 18a2.25 2.25 0 0 0 4.5 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {notificationCountLabel ? <span className="suite-icon-badge">{notificationCountLabel}</span> : null}
      </button>

      {open ? (
        <section className="notification-panel ui-animate-in">
          <header className="notification-panel-header">
            <div>
              <strong>{t('notifications.title', 'Notifications')}</strong>
              <p>{unreadCount ? `${unreadCount} unread` : t('notifications.upToDate', 'Everything is up to date')}</p>
            </div>
            <button
              type="button"
              className="notification-link-btn"
              onClick={() => markNotificationsRead(null)}
              disabled={!unreadCount}
            >
              Mark all read
            </button>
          </header>

          <div className="notification-filter-row">
            {['all', 'unread'].map((filter) => (
              <button
                key={filter}
                type="button"
                className={classNames('notification-filter-pill', notificationFilter === filter && 'is-active')}
                onClick={() => setNotificationFilter(filter)}
              >
                {filter === 'all' ? t('notifications.all', 'All') : t('notifications.unread', 'Unread')}
              </button>
            ))}
          </div>

          <div className="notification-list" role="list">
            {notificationsLoading ? (
              <div className="notification-empty">{t('common.loading', 'Loading…')}</div>
            ) : notifications.length ? (
              notifications.map((notification) => {
                const actionableFriendRequest = notification.type === 'friend_request' && Number(notification?.data?.request_id || 0) > 0;
                return (
                  <article
                    key={notification.id}
                    className={classNames('notification-card', !notification.is_read && 'is-unread')}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      openNotification(notification);
                      setOpen(false);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        openNotification(notification);
                        setOpen(false);
                      }
                    }}
                  >
                    <InitialAvatar name={notification.actor?.name || notification.title} src={resolveApiAssetUrl(notification.actor?.avatar_url)} size="md" />
                    <div className="notification-card-body">
                      <div className="notification-card-top">
                        <strong>{notification.title}</strong>
                        <span>{formatRelativeTime(notification.created_at)}</span>
                      </div>
                      <p>{notification.message}</p>
                      <div className="notification-card-meta">
                        <StatusBadge tone={notificationTone(notification.type)}>
                          {notificationTypeLabel(notification.type)}
                        </StatusBadge>
                        {!notification.is_read ? <span className="notification-dot" aria-hidden="true" /> : null}
                      </div>

                      {actionableFriendRequest ? (
                        <div className="notification-card-actions">
                          <button
                            type="button"
                            className="notification-action-btn accept"
                            disabled={busyId === `accept-${notification.data.request_id}`}
                            onClick={(event) => handleAcceptRequest(event, notification)}
                          >
                            {busyId === `accept-${notification.data.request_id}` ? 'Accepting…' : 'Accept'}
                          </button>
                          <button
                            type="button"
                            className="notification-action-btn"
                            disabled={busyId === `decline-${notification.data.request_id}`}
                            onClick={(event) => handleDeclineRequest(event, notification)}
                          >
                            {busyId === `decline-${notification.data.request_id}` ? 'Declining…' : 'Decline'}
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="notification-empty">{t('notifications.noNotifications', 'No notifications for this filter.')}</div>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
