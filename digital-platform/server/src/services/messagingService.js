import {
  AI_ASSISTANT_ENTITY,
  CONVERSATION_TYPES,
  GROUP_ROLES,
  MESSAGE_STATUS,
  MESSAGE_TYPES,
  WS_EVENTS
} from '@digital/shared';
import { AppError } from '../middleware/errorHandler.js';

export function createMessagingService({ store, emitToUsers, emitToConversation, aiService, pushProvider }) {
  async function ensureMember(conversationId, userId) {
    const member = await store.findOne(
      'conversation_members',
      (m) => m.conversationId === conversationId && m.userId === userId
    );
    if (!member) {
      throw new AppError(403, 'NOT_A_MEMBER', 'You are not a member of this conversation.');
    }
    return member;
  }

  async function getConversationMemberIds(conversationId) {
    const members = await store.filter('conversation_members', (m) => m.conversationId === conversationId);
    return members.map((m) => m.userId);
  }

  async function getOrCreateDirectConversation(userId, targetUserId) {
    if (userId === targetUserId) {
      throw new AppError(400, 'INVALID_TARGET', 'Cannot start a direct chat with yourself.');
    }
    const target = await store.findById('users', targetUserId);
    if (!target) throw new AppError(404, 'USER_NOT_FOUND', 'Target user not found.');
    const blocked = await store.findOne(
      'blocked_users',
      (b) => (b.userId === targetUserId && b.blockedUserId === userId) || (b.userId === userId && b.blockedUserId === targetUserId)
    );
    if (blocked) throw new AppError(403, 'USER_BLOCKED', 'Conversation blocked by privacy settings.');

    const key = [userId, targetUserId].sort().join(':');
    let conv = await store.findOne('conversations', (c) => c.type === CONVERSATION_TYPES.DIRECT && c.directKey === key);
    if (!conv) {
      conv = await store.insert('conversations', {
        type: CONVERSATION_TYPES.DIRECT,
        directKey: key,
        title: '',
        avatarUrl: null,
        disappearingSeconds: 0,
        createdBy: userId
      });
      await store.insert('conversation_members', {
        conversationId: conv.id,
        userId,
        role: GROUP_ROLES.MEMBER,
        isPinned: false,
        isArchived: false,
        isMuted: false,
        isLocked: false,
        unreadCount: 0,
        draftText: ''
      });
      await store.insert('conversation_members', {
        conversationId: conv.id,
        userId: targetUserId,
        role: GROUP_ROLES.MEMBER,
        isPinned: false,
        isArchived: false,
        isMuted: false,
        isLocked: false,
        unreadCount: 0,
        draftText: ''
      });
    }
    return conv;
  }

  async function getOrCreateAiConversation(userId) {
    let conv = await store.findOne(
      'conversations',
      (c) => c.type === CONVERSATION_TYPES.AI && c.createdBy === userId
    );
    if (!conv) {
      conv = await store.insert('conversations', {
        type: CONVERSATION_TYPES.AI,
        title: AI_ASSISTANT_ENTITY.displayNameAr,
        avatarUrl: null,
        disappearingSeconds: 0,
        createdBy: userId
      });
      await store.insert('conversation_members', {
        conversationId: conv.id,
        userId,
        role: GROUP_ROLES.OWNER,
        isPinned: false,
        isArchived: false,
        isMuted: false,
        isLocked: false,
        unreadCount: 0,
        draftText: ''
      });
      await store.insert('conversation_members', {
        conversationId: conv.id,
        userId: AI_ASSISTANT_ENTITY.id,
        role: GROUP_ROLES.MEMBER,
        isPinned: false,
        isArchived: false,
        isMuted: false,
        isLocked: false,
        unreadCount: 0,
        draftText: ''
      });
    }
    return conv;
  }

  async function listConversations(userId, { filter = 'all' } = {}) {
    const memberships = await store.filter('conversation_members', (m) => m.userId === userId);
    const allProfiles = await store.findAll('user_profiles');
    const profileMap = new Map(allProfiles.map((p) => [p.userId, p]));

    const summaries = [];
    for (const m of memberships) {
      const conv = await store.findById('conversations', m.conversationId);
      if (!conv) continue;
      if (filter === 'archived' && !m.isArchived) continue;
      if (filter !== 'archived' && m.isArchived) continue;
      if (filter === 'unread' && (m.unreadCount || 0) === 0) continue;
      if (filter === 'favorites' && !m.isFavorite) continue;
      if (filter === 'groups' && conv.type !== CONVERSATION_TYPES.GROUP) continue;

      const members = await store.filter('conversation_members', (x) => x.conversationId === conv.id);
      let title = conv.title;
      let avatarUrl = conv.avatarUrl || null;
      if (conv.type === CONVERSATION_TYPES.DIRECT) {
        const other = members.find((x) => x.userId !== userId);
        const otherProfile = other ? profileMap.get(other.userId) : null;
        title = otherProfile?.displayName || 'مستخدم ديجيتال';
        avatarUrl = otherProfile?.avatarUrl || null;
      }

      const messages = await store.filter(
        'messages',
        (msg) => msg.conversationId === conv.id && !(msg.deletedForUserIds || []).includes(userId)
      );
      messages.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      summaries.push({
        id: conv.id,
        type: conv.type,
        title,
        avatarUrl,
        description: conv.description || '',
        memberIds: members.map((x) => x.userId),
        unreadCount: m.unreadCount || 0,
        isPinned: Boolean(m.isPinned),
        isArchived: Boolean(m.isArchived),
        isMuted: Boolean(m.isMuted),
        isLocked: Boolean(m.isLocked),
        isFavorite: Boolean(m.isFavorite),
        disappearingSeconds: conv.disappearingSeconds || 0,
        draftText: m.draftText || '',
        lastMessage: messages[0] || null,
        updatedAt: messages[0]?.createdAt || conv.updatedAt
      });
    }

    summaries.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
    return summaries;
  }

  async function listMessages(conversationId, userId, { limit = 50, before = null, search = '', filter = '' } = {}) {
    await ensureMember(conversationId, userId);
    const membership = await store.findOne(
      'conversation_members',
      (m) => m.conversationId === conversationId && m.userId === userId
    );
    const joinCutoff = membership?.shareHistory === false && membership?.joinedAt ? new Date(membership.joinedAt) : null;

    let msgs = await store.filter('messages', (msg) => {
      if (msg.conversationId !== conversationId) return false;
      if ((msg.deletedForUserIds || []).includes(userId)) return false;
      if (msg.expiresAt && new Date(msg.expiresAt) <= new Date()) return false;
      if (joinCutoff && new Date(msg.createdAt) < joinCutoff) return false;
      return true;
    });

    if (search) {
      const q = search.toLowerCase();
      msgs = msgs.filter((m) => String(m.body || '').toLowerCase().includes(q));
    }
    if (filter === 'mentions') {
      msgs = msgs.filter((m) => (m.mentions || []).some((mn) => mn.entityId === userId || mn.type === 'all'));
    }
    if (filter === 'replies') {
      msgs = msgs.filter((m) => Boolean(m.replyToMessageId));
    }
    if (filter === 'starred') {
      msgs = msgs.filter((m) => (m.isStarredBy || []).includes(userId));
    }
    if (filter === 'pinned') {
      msgs = msgs.filter((m) => m.isPinned);
    }
    if (before) {
      const cutoff = new Date(before);
      msgs = msgs.filter((m) => new Date(m.createdAt) < cutoff);
    }

    msgs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return msgs.slice(-Math.min(Number(limit) || 50, 200));
  }

  async function sendMessage(conversationId, senderId, payload) {
    const conv = await store.findById('conversations', conversationId);
    if (!conv) throw new AppError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found.');
    const member = await ensureMember(conversationId, senderId);

    // Group permission enforcement on Backend (never trust client hiding buttons!)
    if (conv.type === CONVERSATION_TYPES.GROUP) {
      const perms = await store.findById('group_permissions', conversationId);
      const isAdmin = member.role === GROUP_ROLES.OWNER || member.role === GROUP_ROLES.ADMIN;
      if (perms?.onlyAdminsSendMessages && !isAdmin) {
        throw new AppError(403, 'ADMIN_ONLY_MESSAGES', 'Only group admins can send messages.');
      }
      if ((payload.attachments || []).length > 0 && perms?.onlyAdminsSendMedia && !isAdmin) {
        throw new AppError(403, 'ADMIN_ONLY_MEDIA', 'Only group admins can send media.');
      }
    }

    const clientMessageId = payload.clientMessageId || store.newId('cmsg');
    // Idempotency guard: prevent duplicate messages on unstable networks
    const duplicate = await store.findOne(
      'messages',
      (m) => m.conversationId === conversationId && m.senderId === senderId && m.clientMessageId === clientMessageId
    );
    if (duplicate) {
      return { message: duplicate, duplicate: true, aiJob: null };
    }

    const settings = await store.findById('application_settings', 'global');
    const maxLen = settings?.limits?.maxMessageLength || 8000;
    const body = String(payload.body || '').trim();
    if (!body && (!payload.attachments || payload.attachments.length === 0) && payload.type === MESSAGE_TYPES.TEXT) {
      throw new AppError(400, 'EMPTY_MESSAGE', 'Message body or attachment is required.');
    }
    if (body.length > maxLen) {
      throw new AppError(400, 'MESSAGE_TOO_LONG', `Message exceeds limit of ${maxLen} characters.`);
    }

    const senderProfile = await store.findById('user_profiles', senderId);
    const mentions = Array.isArray(payload.mentions) ? payload.mentions : [];
    const expiresAt =
      conv.disappearingSeconds > 0
        ? new Date(Date.now() + conv.disappearingSeconds * 1000).toISOString()
        : null;

    const message = await store.insert('messages', {
      clientMessageId,
      conversationId,
      senderId,
      senderName: senderProfile?.displayName || 'مستخدم',
      senderIsAi: senderId === AI_ASSISTANT_ENTITY.id,
      type: payload.type || MESSAGE_TYPES.TEXT,
      body,
      mentions,
      attachments: payload.attachments || [],
      replyToMessageId: payload.replyToMessageId || null,
      forwardedFromId: payload.forwardedFromId || null,
      isPinned: false,
      pinnedUntil: null,
      isStarredBy: [],
      isViewOnce: Boolean(payload.isViewOnce),
      viewedBy: [],
      expiresAt,
      reactions: {},
      status: MESSAGE_STATUS.SENT,
      editedAt: null,
      deletedForEveryone: false,
      deletedForUserIds: [],
      metadata: payload.metadata || {}
    });

    await store.update('conversations', conversationId, { updatedAt: message.createdAt });

    // Increment unread count for all other members
    const members = await store.filter('conversation_members', (m) => m.conversationId === conversationId);
    const recipientIds = [];
    for (const m of members) {
      if (m.userId === senderId) {
        await store.update('conversation_members', m.id, { draftText: '' });
      } else if (m.userId !== AI_ASSISTANT_ENTITY.id) {
        recipientIds.push(m.userId);
        await store.update('conversation_members', m.id, { unreadCount: (m.unreadCount || 0) + 1 });
      }
    }

    if (emitToConversation) {
      emitToConversation(conversationId, WS_EVENTS.MESSAGE_NEW, message);
    }

    // Group mentions event
    const mentionedUserIds = mentions.filter((m) => m.type === 'user').map((m) => m.entityId);
    const hasAllMention = mentions.some((m) => m.type === 'all');
    if (conv.type === CONVERSATION_TYPES.GROUP && (mentionedUserIds.length > 0 || hasAllMention) && emitToUsers) {
      const targets = hasAllMention ? recipientIds : mentionedUserIds.filter((id) => recipientIds.includes(id));
      emitToUsers(targets, WS_EVENTS.GROUP_MENTION, { conversationId, message });
    }

    // Push notifications (best-effort; never blocks sending)
    if (pushProvider && recipientIds.length > 0) {
      const tokens = [];
      for (const rid of recipientIds) {
        const mem = members.find((m) => m.userId === rid);
        if (mem?.isMuted) continue;
        const userTokens = await store.filter('push_tokens', (t) => t.userId === rid);
        tokens.push(...userTokens.map((t) => t.token));
      }
      if (tokens.length > 0) {
        pushProvider
          .sendToTokens(tokens, {
            title: conv.type === CONVERSATION_TYPES.GROUP ? conv.title : message.senderName,
            body: message.isViewOnce ? 'رسالة للعرض مرة واحدة' : body || 'مرفق جديد',
            data: { conversationId, messageId: message.id }
          })
          .catch(() => {});
      }
    }

    // Trigger AI job ONLY for explicit AI entity mention or direct AI conversation (never on AI's own messages!)
    let aiJob = null;
    if (aiService && senderId !== AI_ASSISTANT_ENTITY.id) {
      const hasAiMention = mentions.some(
        (m) => m.type === 'ai' && (m.entityId === AI_ASSISTANT_ENTITY.id || AI_ASSISTANT_ENTITY.aliases.includes(m.entityId))
      );
      if (conv.type === CONVERSATION_TYPES.AI || hasAiMention) {
        aiJob = await aiService.enqueueConversationReply({
          conversation: conv,
          triggerMessage: message,
          requesterUserId: senderId
        });
      }
    }

    return { message, duplicate: false, aiJob };
  }

  async function editMessage(messageId, userId, newBody) {
    const msg = await store.findById('messages', messageId);
    if (!msg) throw new AppError(404, 'MESSAGE_NOT_FOUND', 'Message not found.');
    if (msg.senderId !== userId) throw new AppError(403, 'FORBIDDEN', 'You can only edit your own messages.');
    if (msg.deletedForEveryone) throw new AppError(400, 'MESSAGE_DELETED', 'Cannot edit a deleted message.');

    const updated = await store.update('messages', messageId, {
      body: String(newBody || '').trim(),
      editedAt: new Date().toISOString()
    });
    if (emitToConversation) emitToConversation(msg.conversationId, WS_EVENTS.MESSAGE_EDITED, updated);
    return updated;
  }

  async function deleteMessage(messageId, userId, { forEveryone = false } = {}) {
    const msg = await store.findById('messages', messageId);
    if (!msg) throw new AppError(404, 'MESSAGE_NOT_FOUND', 'Message not found.');
    const member = await ensureMember(msg.conversationId, userId);

    let updated;
    if (forEveryone) {
      const isAdmin = member.role === GROUP_ROLES.OWNER || member.role === GROUP_ROLES.ADMIN;
      if (msg.senderId !== userId && !isAdmin) {
        throw new AppError(403, 'FORBIDDEN', 'Only the sender or group admin can delete for everyone.');
      }
      updated = await store.update('messages', messageId, {
        body: '',
        attachments: [],
        deletedForEveryone: true
      });
    } else {
      const list = new Set(msg.deletedForUserIds || []);
      list.add(userId);
      updated = await store.update('messages', messageId, { deletedForUserIds: [...list] });
    }
    if (emitToConversation) {
      emitToConversation(msg.conversationId, WS_EVENTS.MESSAGE_DELETED, {
        messageId,
        conversationId: msg.conversationId,
        forEveryone,
        deletedBy: userId
      });
    }
    return updated;
  }

  async function toggleReaction(messageId, userId, emoji) {
    const msg = await store.findById('messages', messageId);
    if (!msg) throw new AppError(404, 'MESSAGE_NOT_FOUND', 'Message not found.');
    await ensureMember(msg.conversationId, userId);
    const updated = await store.update('messages', messageId, (current) => {
      const reactions = { ...(current.reactions || {}) };
      const users = new Set(reactions[emoji] || []);
      if (users.has(userId)) users.delete(userId);
      else users.add(userId);
      if (users.size === 0) delete reactions[emoji];
      else reactions[emoji] = [...users];
      return { reactions };
    });
    if (emitToConversation) {
      emitToConversation(msg.conversationId, WS_EVENTS.MESSAGE_REACTION, {
        messageId,
        conversationId: msg.conversationId,
        reactions: updated.reactions
      });
    }
    return updated;
  }

  async function markDelivered(conversationId, userId, messageIds = []) {
    await ensureMember(conversationId, userId);
    const results = [];
    for (const mid of messageIds) {
      const msg = await store.findById('messages', mid);
      if (!msg || msg.conversationId !== conversationId || msg.senderId === userId) continue;
      if (msg.status === MESSAGE_STATUS.SENT) {
        const updated = await store.update('messages', mid, { status: MESSAGE_STATUS.DELIVERED });
        results.push(updated);
        if (emitToConversation) emitToConversation(conversationId, WS_EVENTS.MESSAGE_DELIVERED, { messageId: mid, userId });
      }
    }
    return results;
  }

  async function markRead(conversationId, userId) {
    const member = await ensureMember(conversationId, userId);
    await store.update('conversation_members', member.id, { unreadCount: 0 });
    const settings = await store.findById('user_settings', userId);
    const sendReceipts = settings?.privacy?.readReceipts !== false;

    const msgs = await store.filter(
      'messages',
      (m) => m.conversationId === conversationId && m.senderId !== userId && m.status !== MESSAGE_STATUS.READ
    );
    for (const m of msgs) {
      await store.upsert('message_receipts', `${m.id}:${userId}`, {
        id: `${m.id}:${userId}`,
        messageId: m.id,
        userId,
        readAt: new Date().toISOString()
      });
      if (sendReceipts) {
        await store.update('messages', m.id, { status: MESSAGE_STATUS.READ });
        if (emitToConversation) {
          emitToConversation(conversationId, WS_EVENTS.MESSAGE_READ, { messageId: m.id, conversationId, userId });
        }
      }
    }
    return { readCount: msgs.length, receiptsBroadcast: sendReceipts };
  }

  async function pinMessage(messageId, userId, { pinned = true, pinnedUntil = null } = {}) {
    const msg = await store.findById('messages', messageId);
    if (!msg) throw new AppError(404, 'MESSAGE_NOT_FOUND', 'Message not found.');
    const conv = await store.findById('conversations', msg.conversationId);
    const member = await ensureMember(msg.conversationId, userId);
    if (conv.type === CONVERSATION_TYPES.GROUP) {
      const perms = await store.findById('group_permissions', conv.id);
      if (perms?.onlyAdminsPinMessages && member.role === GROUP_ROLES.MEMBER) {
        throw new AppError(403, 'ADMIN_ONLY_PIN', 'Only admins can pin messages in this group.');
      }
    }
    return store.update('messages', messageId, { isPinned: pinned, pinnedUntil: pinned ? pinnedUntil : null });
  }

  async function toggleStar(messageId, userId) {
    const msg = await store.findById('messages', messageId);
    if (!msg) throw new AppError(404, 'MESSAGE_NOT_FOUND', 'Message not found.');
    await ensureMember(msg.conversationId, userId);
    return store.update('messages', messageId, (current) => {
      const set = new Set(current.isStarredBy || []);
      if (set.has(userId)) set.delete(userId);
      else set.add(userId);
      return { isStarredBy: [...set] };
    });
  }

  async function updateMemberChatPrefs(conversationId, userId, patch) {
    const member = await ensureMember(conversationId, userId);
    const allowed = {};
    for (const key of ['isPinned', 'isArchived', 'isMuted', 'isLocked', 'isFavorite', 'draftText', 'unreadCount', 'wallpaper', 'customSound']) {
      if (patch[key] !== undefined) allowed[key] = patch[key];
    }
    return store.update('conversation_members', member.id, allowed);
  }

  async function scheduleMessage(conversationId, senderId, { body, attachments = [], sendAt, timezone = 'UTC', type = MESSAGE_TYPES.TEXT }) {
    await ensureMember(conversationId, senderId);
    const sendDate = new Date(sendAt);
    if (Number.isNaN(sendDate.getTime()) || sendDate.getTime() <= Date.now()) {
      throw new AppError(400, 'INVALID_SCHEDULE_TIME', 'Scheduled time must be in the future.');
    }
    return store.insert('scheduled_messages', {
      conversationId,
      senderId,
      type,
      body: String(body || '').trim(),
      attachments,
      sendAt: sendDate.toISOString(),
      timezone,
      status: 'pending'
    });
  }

  async function clearChatForUser(conversationId, userId) {
    await ensureMember(conversationId, userId);
    const msgs = await store.filter('messages', (m) => m.conversationId === conversationId);
    for (const m of msgs) {
      if (!(m.deletedForUserIds || []).includes(userId)) {
        await store.update('messages', m.id, {
          deletedForUserIds: [...(m.deletedForUserIds || []), userId]
        });
      }
    }
    return { cleared: true };
  }

  return {
    ensureMember,
    getConversationMemberIds,
    getOrCreateDirectConversation,
    getOrCreateAiConversation,
    listConversations,
    listMessages,
    sendMessage,
    editMessage,
    deleteMessage,
    toggleReaction,
    markDelivered,
    markRead,
    pinMessage,
    toggleStar,
    updateMemberChatPrefs,
    scheduleMessage,
    clearChatForUser
  };
}
