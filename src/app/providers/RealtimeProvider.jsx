import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { env } from '../config/env';
import { useAuth } from './AuthProvider';
import { authService, chatService, notificationService } from '../../shared/lib/services';
import { buildMessagePreview, createWebSocketUrl } from '../../shared/lib/formatters';
import { useToast } from '../../shared/ui/ToastProvider/ToastProvider';
import { ROUTES } from '../router/routes';

const RealtimeContext = createContext(null);

function countUnread(items = []) {
  return items.reduce((total, item) => total + (item?.is_read ? 0 : 1), 0);
}

function normalizeMessage(message, deliveryState = 'sent') {
  return {
    ...message,
    deliveryState: message?.deliveryState || deliveryState,
  };
}

function appendMessage(messagesMap, userId, nextMessage) {
  const currentList = messagesMap[userId] || [];
  const exists = currentList.some((item) => item.id === nextMessage.id || (item.clientMessageId && item.clientMessageId === nextMessage.clientMessageId));
  const nextList = exists
    ? currentList.map((item) => ((item.id === nextMessage.id || (item.clientMessageId && item.clientMessageId === nextMessage.clientMessageId)) ? nextMessage : item))
    : [...currentList, nextMessage];

  return {
    ...messagesMap,
    [userId]: nextList,
  };
}

function replaceOptimisticMessage(messagesMap, userId, clientMessageId, nextMessage) {
  const currentList = messagesMap[userId] || [];
  let replaced = false;
  const nextList = currentList.map((item) => {
    if (item.clientMessageId && item.clientMessageId === clientMessageId) {
      replaced = true;
      return nextMessage;
    }
    return item;
  });

  return {
    ...messagesMap,
    [userId]: replaced ? nextList : [...currentList, nextMessage],
  };
}

function markOptimisticMessageFailed(messagesMap, userId, clientMessageId) {
  const currentList = messagesMap[userId] || [];
  return {
    ...messagesMap,
    [userId]: currentList.map((item) => (
      item.clientMessageId && item.clientMessageId === clientMessageId
        ? { ...item, deliveryState: 'failed' }
        : item
    )),
  };
}

function buildOptimisticMessage(currentUser, receiverId, content, type, attachment, clientMessageId) {
  return {
    id: `tmp-${clientMessageId}`,
    sender_id: currentUser?.id,
    receiver_id: receiverId,
    content: content || '',
    type: type || 'text',
    created_at: new Date().toISOString(),
    attachment: attachment || null,
    is_mine: true,
    deliveryState: 'sending',
    clientMessageId,
  };
}

function updateConversationOnlineState(conversations, userId, isOnline) {
  return conversations.map((conversation) => (
    conversation.user?.id === userId
      ? {
          ...conversation,
          user: {
            ...conversation.user,
            is_online: isOnline,
          },
        }
      : conversation
  ));
}

function updateConversationFromIncoming(conversations, message, activeUser) {
  return conversations.map((conversation) => {
    if (conversation.user?.id !== message.sender_id) return conversation;
    return {
      ...conversation,
      last_message: message,
      unread_count: activeUser?.id === message.sender_id ? 0 : Math.max(1, (conversation.unread_count || 0) + 1),
    };
  });
}

function updateConversationFromOutgoing(conversations, message) {
  const existing = conversations.some((conversation) => conversation.user?.id === message.receiver_id);
  if (!existing) return conversations;
  return conversations.map((conversation) => {
    if (conversation.user?.id !== message.receiver_id) return conversation;
    return {
      ...conversation,
      last_message: message,
    };
  });
}

export function RealtimeProvider({ children }) {
  const navigate = useNavigate();
  const { user, token, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const socketRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const shouldReconnectRef = useRef(true);
  const activeChatUserIdRef = useRef(null);
  const chatOpenRef = useRef(false);
  const notificationFilterRef = useRef('all');
  const refreshNotificationsRef = useRef(null);
  const refreshConversationsRef = useRef(null);

  const [socketStatus, setSocketStatus] = useState('idle');
  const [notifications, setNotifications] = useState([]);
  const [notificationFilter, setNotificationFilter] = useState('all');
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [messagesByUser, setMessagesByUser] = useState({});
  const [messagesLoadingByUser, setMessagesLoadingByUser] = useState({});
  const [chatOpen, setChatOpen] = useState(false);
  const [activeChatUser, setActiveChatUser] = useState(null);
  const [floatingMessage, setFloatingMessage] = useState(null);
  const [socialVersion, setSocialVersion] = useState(0);
  const [taskVersion, setTaskVersion] = useState(0);
  const [reconnectKey, setReconnectKey] = useState(0);

  useEffect(() => {
    activeChatUserIdRef.current = activeChatUser?.id || null;
  }, [activeChatUser]);

  useEffect(() => {
    chatOpenRef.current = chatOpen;
  }, [chatOpen]);

  useEffect(() => {
    notificationFilterRef.current = notificationFilter;
  }, [notificationFilter]);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    setNotificationsLoading(true);
    try {
      const response = await notificationService.list(notificationFilter, 60);
      const nextNotifications = response.notifications || [];
      setNotifications(nextNotifications);
      setUnreadCount(Number(response.unread_count ?? countUnread(nextNotifications)));
    } catch (error) {
      showToast({ tone: 'error', title: 'Notifications unavailable', description: error.message || 'Unable to load notifications.' });
    } finally {
      setNotificationsLoading(false);
    }
  }, [isAuthenticated, notificationFilter, showToast]);

  const refreshConversations = useCallback(async () => {
    if (!isAuthenticated) {
      setConversations([]);
      return;
    }

    setConversationsLoading(true);
    try {
      const response = await chatService.listConversations();
      setConversations(response.conversations || []);
    } catch (error) {
      // keep UI silent here to avoid noise when user has no friendships yet
      console.error(error);
    } finally {
      setConversationsLoading(false);
    }
  }, [isAuthenticated]);

  const loadMessages = useCallback(async (userId, force = false) => {
    if (!userId || (!force && messagesByUser[userId])) {
      return messagesByUser[userId] || [];
    }

    setMessagesLoadingByUser((current) => ({ ...current, [userId]: true }));
    try {
      const response = await chatService.listMessages(userId, 100);
      const nextMessages = (response.messages || []).map((item) => normalizeMessage(item));
      setMessagesByUser((current) => ({ ...current, [userId]: nextMessages }));
      return nextMessages;
    } catch (error) {
      showToast({ tone: 'error', title: 'Conversation unavailable', description: error.message || 'Unable to load messages.' });
      return [];
    } finally {
      setMessagesLoadingByUser((current) => ({ ...current, [userId]: false }));
    }
  }, [messagesByUser, showToast]);

  const markConversationRead = useCallback(async (userId) => {
    if (!userId) return;

    try {
      await chatService.markConversationRead(userId);
    } catch (error) {
      console.error(error);
    }

    setConversations((current) => current.map((conversation) => (
      conversation.user?.id === userId
        ? { ...conversation, unread_count: 0 }
        : conversation
    )));

    setNotifications((current) => {
      const next = current.map((notification) => (
        notification.type === 'chat_message' && notification.actor?.id === userId && !notification.is_read
          ? { ...notification, is_read: true, read_at: notification.read_at || new Date().toISOString() }
          : notification
      ));
      setUnreadCount((previous) => Math.max(0, previous - (countUnread(current) - countUnread(next))));
      return next;
    });
  }, []);

  const openChatWithUser = useCallback(async (chatUser) => {
    if (!chatUser?.id) return;
    setActiveChatUser(chatUser);
    setChatOpen(true);
    setFloatingMessage((current) => (current?.userId === chatUser.id ? null : current));
    await loadMessages(chatUser.id, true);
    await markConversationRead(chatUser.id);
    refreshConversations().catch(() => {});
  }, [loadMessages, markConversationRead, refreshConversations]);

  const openChatByUserId = useCallback(async (userId) => {
    if (!userId) return;
    const conversationUser = conversations.find((item) => item.user?.id === userId)?.user;
    await openChatWithUser(conversationUser || { id: userId, name: `User ${userId}`, email: '', relationship: 'friend', is_online: false });
  }, [conversations, openChatWithUser]);

  const markNotificationsRead = useCallback(async (notificationIds = null) => {
    try {
      await notificationService.markAsRead(notificationIds);
    } catch (error) {
      showToast({ tone: 'error', title: 'Unable to update notifications', description: error.message || 'Please try again.' });
    }

    setNotifications((current) => {
      const idSet = notificationIds ? new Set(notificationIds) : null;
      const next = current.map((item) => (
        !item.is_read && (!idSet || idSet.has(item.id))
          ? { ...item, is_read: true, read_at: item.read_at || new Date().toISOString() }
          : item
      ));
      setUnreadCount((previous) => Math.max(0, previous - (countUnread(current) - countUnread(next))));
      return next;
    });
  }, [showToast]);

  const openNotification = useCallback(async (notification) => {
    if (!notification) return;
    if (!notification.is_read) {
      markNotificationsRead([notification.id]);
    }

    const taskId = Number(notification.entity_id || notification.data?.task_id || 0);
    const friendRequestId = Number(notification.data?.request_id || 0);
    const actorId = Number(notification.actor?.id || notification.data?.sender_id || notification.data?.friend_user_id || 0);

    if (notification.type === 'chat_message' && actorId) {
      await openChatByUserId(actorId);
      return;
    }

    if (notification.type === 'friend_request' || notification.type === 'friend_request_accepted' || friendRequestId) {
      window.dispatchEvent(new Event('ewt:open-connections'));
      return;
    }

    if (notification.type === 'workspace_invitation_created' || notification.type === 'workspace_invitation_resent' || notification.type === 'workspace_invitation_revoked') {
      navigate(`${ROUTES.workspaces}?panel=access`);
      return;
    }

    if (taskId) {
      navigate(`${ROUTES.tasks}?taskId=${taskId}`);
      return;
    }

    navigate(ROUTES.dashboard);
  }, [markNotificationsRead, navigate, openChatByUserId]);

  const sendChatMessage = useCallback(async ({ receiverId, content, type = 'text', filePublicId = null, attachment = null }) => {
    if (!receiverId) return null;

    const clientMessageId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const optimisticMessage = buildOptimisticMessage(user, receiverId, content, type, attachment, clientMessageId);
    setMessagesByUser((current) => appendMessage(current, receiverId, optimisticMessage));
    setConversations((current) => updateConversationFromOutgoing(current, optimisticMessage));

    const payload = {
      receiver_id: receiverId,
      content: content || null,
      type,
      file_public_id: filePublicId,
      client_message_id: clientMessageId,
    };

    try {
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ event: 'send_message', data: payload }));
        return optimisticMessage;
      }

      const message = await chatService.sendMessage(payload);
      const normalized = normalizeMessage(message);
      setMessagesByUser((current) => replaceOptimisticMessage(current, receiverId, clientMessageId, normalized));
      setConversations((current) => updateConversationFromOutgoing(current, normalized));
      refreshConversations().catch(() => {});
      return normalized;
    } catch (error) {
      setMessagesByUser((current) => markOptimisticMessageFailed(current, receiverId, clientMessageId));
      showToast({ tone: 'error', title: 'Message failed', description: error.message || 'Unable to send message.' });
      throw error;
    }
  }, [refreshConversations, showToast, user]);

  const dismissFloatingMessage = useCallback(() => {
    setFloatingMessage(null);
  }, []);

  useEffect(() => {
    refreshNotificationsRef.current = refreshNotifications;
  }, [refreshNotifications]);

  useEffect(() => {
    refreshConversationsRef.current = refreshConversations;
  }, [refreshConversations]);

  const bumpSocialVersion = useCallback(() => {
    setSocialVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      setConversations([]);
      setMessagesByUser({});
      setOnlineUserIds([]);
      return;
    }

    refreshNotifications().catch(() => {});
  }, [isAuthenticated, notificationFilter, refreshNotifications]);

  useEffect(() => {
    if (!isAuthenticated) {
      setConversations([]);
      return;
    }

    refreshConversations().catch(() => {});
  }, [isAuthenticated, refreshConversations, socialVersion]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      shouldReconnectRef.current = false;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      setSocketStatus('idle');
      return undefined;
    }

    let cancelled = false;
    let socket = null;

    const connect = async () => {
      shouldReconnectRef.current = true;
      setSocketStatus('connecting');

      try {
        const response = await authService.createWebSocketTicket();
        if (cancelled) return;
        const wsUrl = createWebSocketUrl(response.ticket, env.apiBaseUrl);
        socket = new WebSocket(wsUrl);
        socketRef.current = socket;
      } catch (error) {
        if (cancelled) return;
        setSocketStatus('error');
        reconnectTimerRef.current = window.setTimeout(() => {
          setReconnectKey((current) => current + 1);
        }, 1800);
        return;
      }

      socket.onopen = () => {
        setSocketStatus('open');
        refreshNotificationsRef.current?.().catch(() => {});
        refreshConversationsRef.current?.().catch(() => {});
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const eventName = payload.event;
          const data = payload.data;

          if (eventName === 'notification_created' && data) {
            setNotifications((current) => {
              const exists = current.some((item) => item.id === data.id);
              if (exists) return current;
              if (notificationFilterRef.current === 'unread' && data.is_read) return current;
              return [data, ...current].slice(0, 60);
            });
            if (!data.is_read) {
              setUnreadCount((current) => current + 1);
            }
            return;
          }

          if (eventName === 'notifications_read' && Array.isArray(data?.notification_ids)) {
            setNotifications((current) => {
              const idSet = new Set(data.notification_ids);
              const next = current.map((item) => (
                idSet.has(item.id)
                  ? { ...item, is_read: true, read_at: item.read_at || new Date().toISOString() }
                  : item
              ));
              setUnreadCount((previous) => Math.max(0, previous - (countUnread(current) - countUnread(next))));
              return next;
            });
            return;
          }

          if (eventName === 'receive_message' && data) {
            const nextMessage = normalizeMessage(data);
            const senderId = Number(nextMessage.sender_id);
            setMessagesByUser((current) => appendMessage(current, senderId, nextMessage));
            setConversations((current) => updateConversationFromIncoming(current, nextMessage, activeChatUserIdRef.current ? { id: activeChatUserIdRef.current } : null));
            refreshConversationsRef.current?.().catch(() => {});

            if (activeChatUserIdRef.current && activeChatUserIdRef.current === senderId && chatOpenRef.current) {
              markConversationRead(senderId);
              return;
            }

            setFloatingMessage({
              userId: senderId,
              message: nextMessage,
              preview: buildMessagePreview(nextMessage),
              createdAt: nextMessage.created_at,
            });
            return;
          }

          if (eventName === 'message_sent' && data?.message) {
            const nextMessage = normalizeMessage(data.message);
            const receiverId = Number(nextMessage.receiver_id);
            setMessagesByUser((current) => replaceOptimisticMessage(current, receiverId, data.client_message_id, nextMessage));
            setConversations((current) => updateConversationFromOutgoing(current, nextMessage));
            refreshConversationsRef.current?.().catch(() => {});
            return;
          }

          if (eventName === 'user_online' && data?.user_id) {
            const userId = Number(data.user_id);
            setOnlineUserIds((current) => (current.includes(userId) ? current : [...current, userId]));
            setConversations((current) => updateConversationOnlineState(current, userId, true));
            if (activeChatUserIdRef.current === userId) {
              setActiveChatUser((current) => (current ? { ...current, is_online: true } : current));
            }
            return;
          }

          if (eventName === 'user_offline' && data?.user_id) {
            const userId = Number(data.user_id);
            setOnlineUserIds((current) => current.filter((item) => item !== userId));
            setConversations((current) => updateConversationOnlineState(current, userId, false));
            if (activeChatUserIdRef.current === userId) {
              setActiveChatUser((current) => (current ? { ...current, is_online: false } : current));
            }
            return;
          }

          if ((eventName === 'task_created' || eventName === 'task_deleted') && data) {
            setTaskVersion((current) => current + 1);
            window.dispatchEvent(new CustomEvent('ewt:task-event', { detail: { event: eventName, data } }));
            return;
          }

          if (eventName === 'error' && data?.message) {
            showToast({ tone: 'error', title: 'Realtime error', description: data.message });
          }
        } catch (error) {
          console.error(error);
        }
      };

      socket.onerror = () => {
        setSocketStatus('error');
      };

      socket.onclose = () => {
        setSocketStatus('closed');
        if (!shouldReconnectRef.current) return;
        reconnectTimerRef.current = window.setTimeout(() => {
          setReconnectKey((current) => current + 1);
        }, 1800);
      };
    };

    connect();

    return () => {
      cancelled = true;
      shouldReconnectRef.current = false;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
      if (socket) {
        socket.close();
      }
    };
  }, [isAuthenticated, markConversationRead, reconnectKey, showToast, token]);

  useEffect(() => {
    if (socketStatus !== 'open') return undefined;

    const intervalId = window.setInterval(() => {
      const socket = socketRef.current;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ event: 'ping', data: { timestamp: new Date().toISOString() } }));
      }
    }, 25000);

    return () => window.clearInterval(intervalId);
  }, [socketStatus]);

  const totalUnreadMessages = useMemo(
    () => conversations.reduce((total, conversation) => total + Number(conversation.unread_count || 0), 0),
    [conversations]
  );

  const value = useMemo(() => ({
    socketStatus,
    notifications,
    unreadCount,
    notificationsLoading,
    notificationFilter,
    setNotificationFilter,
    refreshNotifications,
    markNotificationsRead,
    openNotification,
    conversations,
    conversationsLoading,
    refreshConversations,
    activeChatUser,
    setActiveChatUser,
    chatOpen,
    setChatOpen,
    openChatWithUser,
    openChatByUserId,
    closeChat: () => setChatOpen(false),
    messagesByUser,
    messagesLoadingByUser,
    loadMessages,
    sendChatMessage,
    markConversationRead,
    floatingMessage,
    dismissFloatingMessage,
    totalUnreadMessages,
    socialVersion,
    bumpSocialVersion,
    taskVersion,
    onlineUserIds,
    isUserOnline: (userId) => onlineUserIds.includes(userId),
  }), [
    activeChatUser,
    bumpSocialVersion,
    chatOpen,
    conversations,
    conversationsLoading,
    dismissFloatingMessage,
    floatingMessage,
    loadMessages,
    markConversationRead,
    markNotificationsRead,
    messagesByUser,
    messagesLoadingByUser,
    notificationFilter,
    notifications,
    notificationsLoading,
    onlineUserIds,
    openChatByUserId,
    openChatWithUser,
    openNotification,
    refreshConversations,
    refreshNotifications,
    sendChatMessage,
    socketStatus,
    socialVersion,
    taskVersion,
    totalUnreadMessages,
    unreadCount,
  ]);

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime() {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error('useRealtime must be used within RealtimeProvider');
  }
  return context;
}
