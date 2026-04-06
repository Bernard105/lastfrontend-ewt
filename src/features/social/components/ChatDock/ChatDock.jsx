import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRealtime } from '../../../../app/providers/RealtimeProvider';
import { friendService, uploadService } from '../../../../shared/lib/services';
import { useToast } from '../../../../shared/ui/ToastProvider/ToastProvider';
import { useLanguage } from '../../../../app/providers/LanguageProvider';
import InitialAvatar from '../../../../shared/ui/InitialAvatar/InitialAvatar';
import EmptyState from '../../../../shared/ui/EmptyState/EmptyState';
import {
  buildMessagePreview,
  classNames,
  formatRelativeTime,
  resolveApiAssetUrl,
} from '../../../../shared/lib/formatters';
import './ChatDock.css';

const QUICK_EMOJIS = ['😀', '😊', '😂', '😍', '😎', '🤔', '🙏', '👍', '👏', '🎉', '🔥', '🚀', '✅', '💯', '💡', '👀'];

const EMOJI_CATALOG = [
  { emoji: '😊', label: 'smile', aliases: ['smile', 'happy', 'glad', 'nice'] },
  { emoji: '😄', label: 'joy', aliases: ['joy', 'happy', 'excited', 'yay'] },
  { emoji: '🎉', label: 'celebrate', aliases: ['celebrate', 'party', 'happy', 'win', 'launch'] },
  { emoji: '👍', label: 'thumbs up', aliases: ['thumbsup', 'approve', 'ok', 'yes', 'done'] },
  { emoji: '🙏', label: 'thanks', aliases: ['thanks', 'thankyou', 'grateful', 'please'] },
  { emoji: '🔥', label: 'fire', aliases: ['fire', 'hot', 'awesome', 'ship'] },
  { emoji: '🚀', label: 'rocket', aliases: ['rocket', 'launch', 'ship', 'go'] },
  { emoji: '💯', label: 'hundred', aliases: ['hundred', 'perfect', 'agree', 'great'] },
  { emoji: '✅', label: 'check', aliases: ['check', 'done', 'complete', 'approved'] },
  { emoji: '🤝', label: 'handshake', aliases: ['handshake', 'deal', 'team', 'collab'] },
  { emoji: '👀', label: 'eyes', aliases: ['eyes', 'look', 'review', 'watch'] },
  { emoji: '🤔', label: 'thinking', aliases: ['thinking', 'hmm', 'question', 'consider'] },
  { emoji: '😅', label: 'relief', aliases: ['relief', 'phew', 'awkward', 'oops'] },
  { emoji: '😎', label: 'cool', aliases: ['cool', 'nice', 'sharp'] },
  { emoji: '💡', label: 'idea', aliases: ['idea', 'brainstorm', 'insight'] },
  { emoji: '📌', label: 'pin', aliases: ['pin', 'important', 'note'] },
];

function formatMessageTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(date);
}

function deliveryLabel(message) {
  if (!message?.is_mine) return '';
  if (message.deliveryState === 'sending') return 'Sending';
  if (message.deliveryState === 'failed') return 'Failed';
  return 'Sent';
}

function getSuggestionToken(text, cursor) {
  const source = String(text || '');
  const safeCursor = Math.max(0, Math.min(typeof cursor === 'number' ? cursor : source.length, source.length));
  let start = safeCursor;
  while (start > 0 && !/\s/.test(source[start - 1])) {
    start -= 1;
  }

  const raw = source.slice(start, safeCursor).trim();
  if (!raw) return null;

  const colonTriggered = raw.startsWith(':');
  const query = colonTriggered ? raw.slice(1) : raw;
  if (query.length < (colonTriggered ? 1 : 3)) return null;
  if (!/^[a-z0-9_+-]+$/i.test(query)) return null;

  return { start, end: safeCursor, colonTriggered, query: query.toLowerCase() };
}

function getEmojiSuggestions(token) {
  if (!token?.query) return [];
  return EMOJI_CATALOG
    .map((entry) => {
      const exactAlias = entry.aliases.some((alias) => alias === token.query);
      const aliasMatch = entry.aliases.some((alias) => alias.includes(token.query));
      const labelMatch = entry.label.replace(/\s+/g, '').includes(token.query) || entry.label.includes(token.query);
      if (!exactAlias && !aliasMatch && !labelMatch) return null;
      return { ...entry, score: exactAlias ? 100 : aliasMatch ? 70 : 50 };
    })
    .filter(Boolean)
    .sort((left, right) => right.score - left.score || left.label.localeCompare(right.label))
    .slice(0, 6);
}

function applySuggestionToDraft(text, selectionStart, selectionEnd, suggestion) {
  const token = getSuggestionToken(text, selectionStart);
  if (!token) {
    const nextText = `${text}${text.endsWith(' ') || !text ? '' : ' '}${suggestion.emoji} `;
    return { text: nextText, cursor: nextText.length };
  }

  const prefix = text.slice(0, token.start);
  const suffix = text.slice(selectionEnd ?? token.end);
  const spacer = suffix.startsWith(' ') || !suffix ? '' : ' ';
  const nextText = `${prefix}${suggestion.emoji}${spacer}${suffix}`;
  const nextCursor = `${prefix}${suggestion.emoji}${spacer}`.length;
  return { text: nextText, cursor: nextCursor };
}

function sortChatUsers(items = [], isUserOnline) {
  return [...items].sort((left, right) => {
    const leftOnline = isUserOnline(left.id) || left.is_online;
    const rightOnline = isUserOnline(right.id) || right.is_online;
    if (leftOnline !== rightOnline) return leftOnline ? -1 : 1;

    const leftTime = new Date(left.last_message_at || left.lastMessageAt || 0).getTime() || 0;
    const rightTime = new Date(right.last_message_at || right.lastMessageAt || 0).getTime() || 0;
    if (leftTime !== rightTime) return rightTime - leftTime;

    return String(left.name || '').localeCompare(String(right.name || ''));
  });
}

export default function ChatDock() {
  const {
    chatOpen,
    setChatOpen,
    closeChat,
    conversations,
    conversationsLoading,
    activeChatUser,
    openChatWithUser,
    openChatByUserId,
    messagesByUser,
    messagesLoadingByUser,
    loadMessages,
    sendChatMessage,
    floatingMessage,
    dismissFloatingMessage,
    totalUnreadMessages,
    isUserOnline,
    socialVersion,
  } = useRealtime();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const [friends, setFriends] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [composerSelection, setComposerSelection] = useState({ start: 0, end: 0 });
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const [dismissedSuggestions, setDismissedSuggestions] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const fileInputRef = useRef(null);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  const activeMessages = useMemo(
    () => (activeChatUser?.id ? (messagesByUser[activeChatUser.id] || []) : []),
    [activeChatUser?.id, messagesByUser],
  );

  const activeToken = useMemo(() => getSuggestionToken(draft, composerSelection.start), [composerSelection.start, draft]);
  const emojiSuggestions = useMemo(() => getEmojiSuggestions(activeToken), [activeToken]);
  const visibleSuggestions = dismissedSuggestions ? [] : emojiSuggestions;

  const mergedThreads = useMemo(() => {
    const conversationMap = new Map((conversations || []).map((conversation) => [conversation.user.id, conversation]));
    const baseFriends = sortChatUsers(friends, isUserOnline);

    const merged = baseFriends.map((friend) => {
      const conversation = conversationMap.get(friend.id);
      return {
        user: {
          ...friend,
          is_online: isUserOnline(friend.id) || friend.is_online,
        },
        last_message: conversation?.last_message || null,
        unread_count: Number(conversation?.unread_count || 0),
      };
    });

    for (const conversation of conversations || []) {
      if (!merged.some((item) => item.user.id === conversation.user.id)) {
        merged.push({
          ...conversation,
          user: {
            ...conversation.user,
            is_online: isUserOnline(conversation.user.id) || conversation.user.is_online,
          },
        });
      }
    }

    return sortChatUsers(
      merged.map((item) => ({
        ...item.user,
        unread_count: item.unread_count,
        last_message_at: item.last_message?.created_at || item.user.last_message_at,
        last_message: item.last_message,
      })),
      isUserOnline,
    ).map((user) => ({
      user,
      last_message: user.last_message || null,
      unread_count: Number(user.unread_count || 0),
    }));
  }, [conversations, friends, isUserOnline]);

  useEffect(() => {
    if (activeSuggestionIndex >= visibleSuggestions.length) {
      setActiveSuggestionIndex(0);
    }
  }, [activeSuggestionIndex, visibleSuggestions.length]);

  useEffect(() => {
    let active = true;
    const loadFriends = async () => {
      setFriendsLoading(true);
      try {
        const response = await friendService.list();
        if (!active) return;
        setFriends(response.friends || []);
      } catch (error) {
        if (!active) return;
        setFriends([]);
      } finally {
        if (active) setFriendsLoading(false);
      }
    };

    loadFriends().catch(() => {});
    return () => {
      active = false;
    };
  }, [socialVersion, conversations.length]);

  useEffect(() => {
    if (chatOpen && !activeChatUser && mergedThreads.length) {
      openChatWithUser(mergedThreads[0].user).catch(() => {});
    }
  }, [activeChatUser, chatOpen, mergedThreads, openChatWithUser]);

  useEffect(() => {
    if (chatOpen && activeChatUser?.id) {
      loadMessages(activeChatUser.id).catch(() => {});
    }
  }, [activeChatUser?.id, chatOpen, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages, activeChatUser?.id]);

  const focusComposer = (cursor) => {
    window.requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(cursor, cursor);
      setComposerSelection({ start: cursor, end: cursor });
    });
  };

  const insertEmoji = (emoji) => {
    const start = typeof composerSelection.start === 'number' ? composerSelection.start : draft.length;
    const end = typeof composerSelection.end === 'number' ? composerSelection.end : start;
    const prefix = draft.slice(0, start);
    const suffix = draft.slice(end);
    const needsLeadingSpace = prefix && !/\s$/.test(prefix);
    const needsTrailingSpace = !suffix || !/^\s/.test(suffix);
    const nextText = `${prefix}${needsLeadingSpace ? ' ' : ''}${emoji}${needsTrailingSpace ? ' ' : ''}${suffix}`;
    const nextCursor = `${prefix}${needsLeadingSpace ? ' ' : ''}${emoji}${needsTrailingSpace ? ' ' : ''}`.length;
    setDraft(nextText);
    setDismissedSuggestions(false);
    setPickerOpen(false);
    focusComposer(nextCursor);
  };

  const handleDraftChange = (event) => {
    setDraft(event.target.value);
    setComposerSelection({
      start: event.target.selectionStart ?? event.target.value.length,
      end: event.target.selectionEnd ?? event.target.value.length,
    });
    setDismissedSuggestions(false);
  };

  const applyEmojiSuggestion = (suggestion) => {
    const next = applySuggestionToDraft(draft, composerSelection.start, composerSelection.end, suggestion);
    setDraft(next.text);
    setDismissedSuggestions(false);
    focusComposer(next.cursor);
  };

  const handleSend = async () => {
    if (!activeChatUser?.id || !draft.trim()) return;
    const content = draft.trim();
    setDraft('');
    setDismissedSuggestions(false);
    setPickerOpen(false);
    setComposerSelection({ start: 0, end: 0 });

    try {
      await sendChatMessage({ receiverId: activeChatUser.id, content, type: 'text' });
    } catch {
      setDraft(content);
      focusComposer(content.length);
    }
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !activeChatUser?.id) return;

    setUploading(true);
    try {
      const asset = await uploadService.uploadAsset(file);
      await sendChatMessage({
        receiverId: activeChatUser.id,
        content: asset.original_file_name || file.name,
        type: asset.is_image ? 'image' : 'file',
        filePublicId: asset.public_id,
        attachment: asset,
      });
    } catch (error) {
      showToast({ tone: 'error', title: 'Upload failed', description: error.message || 'Unable to upload attachment.' });
    } finally {
      setUploading(false);
    }
  };

  const launcherLabel = totalUnreadMessages > 99 ? '99+' : totalUnreadMessages;
  const floatingConversation = floatingMessage?.userId
    ? mergedThreads.find((conversation) => conversation.user?.id === floatingMessage.userId)
    : null;

  return (
    <>
      {!chatOpen ? (
        <button type="button" className="chat-launcher" onClick={() => setChatOpen(true)} aria-label={t('chat.openChat', 'Open chat')}>
          <span aria-hidden="true">💬</span>
          {launcherLabel ? <span className="chat-launcher-badge">{launcherLabel}</span> : null}
        </button>
      ) : null}

      {!chatOpen && floatingMessage ? (
        <div className="chat-floating-toast ui-animate-in">
          <button
            type="button"
            className="ui-close-button ui-close-button-absolute chat-floating-close"
            onClick={dismissFloatingMessage}
            aria-label={t('chat.dismissPreview', 'Dismiss message preview')}
          >
            ×
          </button>
          <button
            type="button"
            className="chat-floating-body"
            onClick={() => {
              openChatByUserId(floatingMessage.userId).catch(() => {});
              setChatOpen(true);
              dismissFloatingMessage();
            }}
          >
            <InitialAvatar
              name={floatingConversation?.user?.name || `User ${floatingMessage.userId}`}
              src={resolveApiAssetUrl(floatingConversation?.user?.avatar_url)}
              online={isUserOnline(floatingMessage.userId) || floatingConversation?.user?.is_online}
              size="md"
            />
            <div>
              <strong>{floatingConversation?.user?.name || `User ${floatingMessage.userId}`}</strong>
              <p>{floatingMessage.preview || 'New message'}</p>
              <small>{formatRelativeTime(floatingMessage.createdAt)}</small>
            </div>
          </button>
        </div>
      ) : null}

      {chatOpen ? (
        <aside className="chat-panel ui-animate-in" aria-label="Direct collaboration chat panel">
          <button
            type="button"
            className="ui-close-button ui-close-button-absolute chat-panel-close"
            onClick={closeChat}
            aria-label={t('chat.closeChat', 'Close chat panel')}
          >
            ×
          </button>

          <div className="chat-sidebar">
            <div className="chat-sidebar-header">
              <div>
                <strong>{t('chat.messages', 'Messages')}</strong>
                <p>{totalUnreadMessages ? t('chat.unread', '{count} unread').replace('{count}', String(totalUnreadMessages)) : t('chat.friendsListDescription', 'The messenger now keeps the full friend list visible, even if a conversation has not started yet.')}</p>
              </div>
            </div>

            <div className="chat-conversation-list">
              {conversationsLoading || friendsLoading ? (
                <div className="chat-empty">{t('common.loading', 'Loading…')}</div>
              ) : mergedThreads.length ? (
                mergedThreads.map((conversation) => {
                  const online = isUserOnline(conversation.user.id) || conversation.user.is_online;
                  return (
                    <button
                      key={conversation.user.id}
                      type="button"
                      className={classNames('chat-conversation-item', activeChatUser?.id === conversation.user.id && 'is-active')}
                      onClick={() => openChatWithUser({ ...conversation.user, is_online: online }).catch(() => {})}
                    >
                      <InitialAvatar
                        name={conversation.user.name}
                        src={resolveApiAssetUrl(conversation.user.avatar_url)}
                        size="md"
                        online={online}
                      />
                      <div className="chat-conversation-copy">
                        <div className="chat-conversation-top">
                          <strong>{conversation.user.name}</strong>
                          <span>{formatRelativeTime(conversation.last_message?.created_at || conversation.user.last_message_at)}</span>
                        </div>
                        <p>{conversation.last_message ? buildMessagePreview(conversation.last_message) : t('chat.startConversation', 'Start conversation')}</p>
                        <small>{online ? t('chat.online', 'Online') : t('chat.offline', 'Offline')}</small>
                      </div>
                      {conversation.unread_count ? <span className="chat-unread-pill">{conversation.unread_count}</span> : null}
                    </button>
                  );
                })
              ) : (
                <EmptyState
                  icon="💬"
                  eyebrow={t('chat.allFriends', 'All friends')}
                  title={t('chat.noConversations', 'No messages yet')}
                  description={t('chat.noConversationsDescription', 'Your full friend list stays visible here. Start a conversation whenever you need it.')}
                />
              )}
            </div>
          </div>

          <div className="chat-main">
            {activeChatUser ? (
              <>
                <header className="chat-main-header">
                  <div className="chat-main-user">
                    <InitialAvatar
                      name={activeChatUser.name}
                      src={resolveApiAssetUrl(activeChatUser.avatar_url)}
                      size="lg"
                      online={isUserOnline(activeChatUser.id) || activeChatUser.is_online}
                    />
                    <div>
                      <strong>{activeChatUser.name}</strong>
                      <p>{isUserOnline(activeChatUser.id) || activeChatUser.is_online ? t('chat.online', 'Online') : t('chat.offline', 'Offline')}</p>
                    </div>
                  </div>
                  <button type="button" className="chat-attach-btn" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                    {uploading ? t('chat.uploading', 'Uploading…') : t('chat.attach', 'Attach')}
                  </button>
                  <input ref={fileInputRef} type="file" hidden onChange={handleUpload} />
                </header>

                <div className="chat-message-list">
                  {messagesLoadingByUser[activeChatUser.id] ? (
                    <div className="chat-empty">{t('chat.loadingMessages', 'Loading messages…')}</div>
                  ) : activeMessages.length ? (
                    activeMessages.map((message) => (
                      <div key={message.id} className={classNames('chat-message-row', message.is_mine && 'is-mine')}>
                        {!message.is_mine ? (
                          <InitialAvatar
                            name={activeChatUser.name}
                            src={resolveApiAssetUrl(activeChatUser.avatar_url)}
                            size="sm"
                            className="chat-message-avatar"
                            online={isUserOnline(activeChatUser.id) || activeChatUser.is_online}
                          />
                        ) : <span className="chat-message-avatar-spacer" aria-hidden="true" />}
                        <div className={classNames('chat-bubble', message.is_mine && 'is-mine', message.deliveryState === 'failed' && 'is-failed')}>
                          {message.attachment?.is_image ? (
                            <a href={resolveApiAssetUrl(message.attachment.url)} target="_blank" rel="noreferrer" className="chat-image-link">
                              <img src={resolveApiAssetUrl(message.attachment.url)} alt={message.attachment.original_file_name || 'Chat attachment'} className="chat-image-preview" />
                            </a>
                          ) : null}

                          {message.attachment && !message.attachment.is_image ? (
                            <a href={resolveApiAssetUrl(message.attachment.download_url || message.attachment.url)} target="_blank" rel="noreferrer" className="chat-file-chip">
                              <span aria-hidden="true">📎</span>
                              <span>{message.attachment.original_file_name || message.content || 'Attachment'}</span>
                            </a>
                          ) : null}

                          {message.content && (!message.attachment || message.type === 'text') ? <p>{message.content}</p> : null}
                          {message.attachment?.is_image && message.content ? <small className="chat-image-caption">{message.content}</small> : null}
                          <div className="chat-bubble-meta">
                            <span>{formatMessageTime(message.created_at)}</span>
                            {message.is_mine ? <span>{deliveryLabel(message)}</span> : null}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="chat-empty">{t('chat.shareUpdate', 'Share an update to start the conversation.')}</div>
                  )}
                  <div ref={bottomRef} />
                </div>

                <div className="chat-composer">
                  <div className="chat-composer-side">
                    <div className="chat-emoji-wrap">
                      <button
                        type="button"
                        className={classNames('chat-emoji-btn', pickerOpen && 'is-open')}
                        onClick={() => setPickerOpen((current) => !current)}
                        aria-label="Open emoji picker"
                        aria-expanded={pickerOpen}
                      >
                        😊
                      </button>
                      {pickerOpen ? (
                        <div className="chat-emoji-panel ui-animate-in" role="dialog" aria-label="Emoji picker">
                          <div className="chat-suggestion-title">Quick emoji</div>
                          <div className="chat-emoji-grid">
                            {QUICK_EMOJIS.map((emoji) => (
                              <button key={emoji} type="button" className="chat-emoji-cell" onMouseDown={(event) => event.preventDefault()} onClick={() => insertEmoji(emoji)}>
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="chat-composer-field">
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      value={draft}
                      placeholder="Type a message…"
                      aria-label="Message input"
                      onChange={handleDraftChange}
                      onClick={(event) => setComposerSelection({ start: event.target.selectionStart ?? draft.length, end: event.target.selectionEnd ?? draft.length })}
                      onSelect={(event) => setComposerSelection({ start: event.target.selectionStart ?? draft.length, end: event.target.selectionEnd ?? draft.length })}
                      onKeyDown={(event) => {
                        if (visibleSuggestions.length) {
                          if (event.key === 'ArrowDown') {
                            event.preventDefault();
                            setActiveSuggestionIndex((current) => (current + 1) % visibleSuggestions.length);
                            return;
                          }
                          if (event.key === 'ArrowUp') {
                            event.preventDefault();
                            setActiveSuggestionIndex((current) => (current - 1 + visibleSuggestions.length) % visibleSuggestions.length);
                            return;
                          }
                          if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey) {
                            event.preventDefault();
                            applyEmojiSuggestion(visibleSuggestions[activeSuggestionIndex]);
                            return;
                          }
                          if (event.key === 'Escape') {
                            event.preventDefault();
                            setDismissedSuggestions(true);
                            setPickerOpen(false);
                            return;
                          }
                        }
                        if (event.key === 'Enter' && !event.shiftKey) {
                          event.preventDefault();
                          handleSend();
                        }
                      }}
                    />
                    {visibleSuggestions.length ? (
                      <div className="chat-suggestion-panel" role="listbox" aria-label="Emoji suggestions">
                        <div className="chat-suggestion-title">Emoji suggestions</div>
                        <div className="chat-suggestion-list">
                          {visibleSuggestions.map((suggestion, index) => (
                            <button
                              key={`${suggestion.emoji}-${suggestion.label}`}
                              type="button"
                              role="option"
                              aria-selected={index === activeSuggestionIndex}
                              className={classNames('chat-suggestion-item', index === activeSuggestionIndex && 'is-active')}
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => applyEmojiSuggestion(suggestion)}
                            >
                              <span className="chat-suggestion-emoji" aria-hidden="true">{suggestion.emoji}</span>
                              <span className="chat-suggestion-copy">
                                <strong>{suggestion.label}</strong>
                                <small>{suggestion.aliases.slice(0, 3).join(' · ')}</small>
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                  <button type="button" className="chat-send-btn" onClick={handleSend} disabled={!draft.trim()}>
                    Send
                  </button>
                </div>
              </>
            ) : (
              <div className="chat-main-empty">
                <EmptyState
                  icon="💬"
                  eyebrow={t('chat.ready', 'Direct collaboration chat is ready')}
                  title={t('chat.startConversation', 'Start conversation')}
                  description={t('chat.noConversationsDescription', 'Your full friend list stays visible here. Start a conversation whenever you need it.')}
                />
              </div>
            )}
          </div>
        </aside>
      ) : null}
    </>
  );
}
