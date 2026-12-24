import crypto from 'node:crypto';
import { AI_ASSISTANT_ENTITY, CONVERSATION_TYPES, GROUP_ROLES, WS_EVENTS } from '@digital/shared';
import { AppError } from '../middleware/errorHandler.js';

export function createGroupService({ store, emitToConversation }) {
  async function getGroupWithDetails(groupId, userId) {
    const group = await store.findById('groups', groupId);
    if (!group) throw new AppError(404, 'GROUP_NOT_FOUND', 'Group not found.');
    const members = await store.filter('conversation_members', (m) => m.conversationId === groupId);
    const isMember = members.some((m) => m.userId === userId);
    if (!isMember) throw new AppError(403, 'FORBIDDEN', 'You are not a member of this group.');
    const permissions = await store.findById('group_permissions', groupId);
    const tags = await store.filter('member_tags', (t) => t.groupId === groupId);
    const invites = await store.filter('group_invites', (i) => i.groupId === groupId && i.active);
    const joinRequests = await store.filter('group_join_requests', (r) => r.groupId === groupId && r.status === 'pending');
    return { ...group, members, permissions, tags, invites, joinRequests };
  }

  async function assertAdmin(groupId, userId) {
    const member = await store.findOne(
      'conversation_members',
      (m) => m.conversationId === groupId && m.userId === userId
    );
    if (!member || (member.role !== GROUP_ROLES.OWNER && member.role !== GROUP_ROLES.ADMIN)) {
      throw new AppError(403, 'ADMIN_REQUIRED', 'Group admin privileges required.');
    }
    return member;
  }

  async function createGroup(creatorId, payload) {
    const name = String(payload.name || '').trim();
    if (!name) throw new AppError(400, 'GROUP_NAME_REQUIRED', 'Group name is required.');

    const conv = await store.insert('conversations', {
      type: CONVERSATION_TYPES.GROUP,
      title: name,
      description: String(payload.description || '').trim(),
      avatarUrl: payload.avatarUrl || null,
      disappearingSeconds: Number(payload.disappearingSeconds || 0),
      createdBy: creatorId
    });

    const group = await store.insert('groups', {
      id: conv.id,
      conversationId: conv.id,
      name,
      description: String(payload.description || '').trim(),
      avatarUrl: payload.avatarUrl || null,
      ownerId: creatorId,
      requireJoinApproval: Boolean(payload.requireJoinApproval),
      shareHistoryWithNewMembers: payload.shareHistoryWithNewMembers !== false
    });

    await store.insert('group_permissions', {
      id: conv.id,
      groupId: conv.id,
      onlyAdminsSendMessages: false,
      onlyAdminsSendMedia: false,
      onlyAdminsEditInfo: true,
      onlyAdminsAddMembers: false,
      onlyAdminsPinMessages: true,
      allowAiMentions: true
    });

    await store.insert('conversation_members', {
      conversationId: conv.id,
      userId: creatorId,
      role: GROUP_ROLES.OWNER,
      isPinned: false,
      isArchived: false,
      isMuted: false,
      isLocked: false,
      unreadCount: 0,
      shareHistory: true,
      joinedAt: new Date().toISOString()
    });

    const memberIds = [...new Set((payload.memberIds || []).filter((id) => id && id !== creatorId))];
    for (const memberId of memberIds) {
      await store.insert('conversation_members', {
        conversationId: conv.id,
        userId: memberId,
        role: GROUP_ROLES.MEMBER,
        isPinned: false,
        isArchived: false,
        isMuted: false,
        isLocked: false,
        unreadCount: 0,
        shareHistory: group.shareHistoryWithNewMembers,
        joinedAt: new Date().toISOString()
      });
    }

    // Include AI assistant entity as mentionable group participant
    await store.insert('conversation_members', {
      conversationId: conv.id,
      userId: AI_ASSISTANT_ENTITY.id,
      role: GROUP_ROLES.MEMBER,
      isSystemBot: true,
      unreadCount: 0,
      joinedAt: new Date().toISOString()
    });

    const invite = await createInviteLink(conv.id, creatorId, { skipAdminCheck: true });
    return { group, conversation: conv, invite };
  }

  async function updateGroup(groupId, userId, patch) {
    const perms = await store.findById('group_permissions', groupId);
    if (perms?.onlyAdminsEditInfo !== false) {
      await assertAdmin(groupId, userId);
    }
    const allowed = {};
    if (patch.name !== undefined) allowed.name = String(patch.name).trim();
    if (patch.description !== undefined) allowed.description = String(patch.description).trim();
    if (patch.avatarUrl !== undefined) allowed.avatarUrl = patch.avatarUrl || null;
    if (patch.requireJoinApproval !== undefined) allowed.requireJoinApproval = Boolean(patch.requireJoinApproval);
    if (patch.shareHistoryWithNewMembers !== undefined) {
      allowed.shareHistoryWithNewMembers = Boolean(patch.shareHistoryWithNewMembers);
    }
    const updated = await store.update('groups', groupId, allowed);
    if (!updated) throw new AppError(404, 'GROUP_NOT_FOUND', 'Group not found.');
    if (allowed.name || allowed.description !== undefined || allowed.avatarUrl !== undefined) {
      await store.update('conversations', groupId, {
        ...(allowed.name ? { title: allowed.name } : {}),
        ...(allowed.description !== undefined ? { description: allowed.description } : {}),
        ...(allowed.avatarUrl !== undefined ? { avatarUrl: allowed.avatarUrl } : {})
      });
    }
    if (emitToConversation) emitToConversation(groupId, WS_EVENTS.GROUP_UPDATED, updated);
    return updated;
  }

  async function updatePermissions(groupId, userId, patch) {
    await assertAdmin(groupId, userId);
    const updated = await store.update('group_permissions', groupId, {
      ...(patch.onlyAdminsSendMessages !== undefined ? { onlyAdminsSendMessages: Boolean(patch.onlyAdminsSendMessages) } : {}),
      ...(patch.onlyAdminsSendMedia !== undefined ? { onlyAdminsSendMedia: Boolean(patch.onlyAdminsSendMedia) } : {}),
      ...(patch.onlyAdminsEditInfo !== undefined ? { onlyAdminsEditInfo: Boolean(patch.onlyAdminsEditInfo) } : {}),
      ...(patch.onlyAdminsAddMembers !== undefined ? { onlyAdminsAddMembers: Boolean(patch.onlyAdminsAddMembers) } : {}),
      ...(patch.onlyAdminsPinMessages !== undefined ? { onlyAdminsPinMessages: Boolean(patch.onlyAdminsPinMessages) } : {}),
      ...(patch.allowAiMentions !== undefined ? { allowAiMentions: Boolean(patch.allowAiMentions) } : {})
    });
    if (emitToConversation) emitToConversation(groupId, WS_EVENTS.GROUP_UPDATED, { groupId, permissions: updated });
    return updated;
  }

  async function addMember(groupId, actorId, targetUserId) {
    const group = await store.findById('groups', groupId);
    if (!group) throw new AppError(404, 'GROUP_NOT_FOUND', 'Group not found.');
    const perms = await store.findById('group_permissions', groupId);
    if (perms?.onlyAdminsAddMembers) await assertAdmin(groupId, actorId);
    const existing = await store.findOne(
      'conversation_members',
      (m) => m.conversationId === groupId && m.userId === targetUserId
    );
    if (existing) return existing;
    const member = await store.insert('conversation_members', {
      conversationId: groupId,
      userId: targetUserId,
      role: GROUP_ROLES.MEMBER,
      isPinned: false,
      isArchived: false,
      isMuted: false,
      isLocked: false,
      unreadCount: 0,
      shareHistory: group.shareHistoryWithNewMembers !== false,
      joinedAt: new Date().toISOString()
    });
    if (emitToConversation) emitToConversation(groupId, WS_EVENTS.GROUP_MEMBER_ADDED, { groupId, userId: targetUserId });
    return member;
  }

  async function removeMember(groupId, actorId, targetUserId) {
    if (actorId !== targetUserId) await assertAdmin(groupId, actorId);
    const member = await store.findOne(
      'conversation_members',
      (m) => m.conversationId === groupId && m.userId === targetUserId
    );
    if (!member) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
    if (member.role === GROUP_ROLES.OWNER && actorId !== targetUserId) {
      throw new AppError(403, 'CANNOT_REMOVE_OWNER', 'Cannot remove the group owner.');
    }
    await store.remove('conversation_members', member.id);
    if (emitToConversation) emitToConversation(groupId, WS_EVENTS.GROUP_MEMBER_REMOVED, { groupId, userId: targetUserId });
    return { removed: true };
  }

  async function setMemberRole(groupId, actorId, targetUserId, role) {
    const actor = await assertAdmin(groupId, actorId);
    if (![GROUP_ROLES.ADMIN, GROUP_ROLES.MEMBER].includes(role)) {
      throw new AppError(400, 'INVALID_ROLE', 'Role must be admin or member.');
    }
    const member = await store.findOne(
      'conversation_members',
      (m) => m.conversationId === groupId && m.userId === targetUserId
    );
    if (!member) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
    if (member.role === GROUP_ROLES.OWNER) {
      throw new AppError(403, 'CANNOT_DEMOTE_OWNER', 'Cannot change the owner role.');
    }
    if (role === GROUP_ROLES.MEMBER && actor.role !== GROUP_ROLES.OWNER && member.role === GROUP_ROLES.ADMIN) {
      throw new AppError(403, 'OWNER_REQUIRED', 'Only the group owner can revoke admin rights.');
    }
    const updated = await store.update('conversation_members', member.id, { role });
    if (emitToConversation) emitToConversation(groupId, WS_EVENTS.GROUP_UPDATED, { groupId, updatedMember: updated });
    return updated;
  }

  async function createInviteLink(groupId, actorId, { skipAdminCheck = false } = {}) {
    if (!skipAdminCheck) await assertAdmin(groupId, actorId);
    const code = crypto.randomBytes(8).toString('base64url');
    return store.insert('group_invites', {
      groupId,
      code,
      createdBy: actorId,
      active: true,
      qrPayload: `digitalapp://join/group/${code}`
    });
  }

  async function joinViaInvite(code, userId) {
    const invite = await store.findOne('group_invites', (i) => i.code === code && i.active);
    if (!invite) throw new AppError(404, 'INVITE_INVALID', 'Group invite link is invalid or revoked.');
    const group = await store.findById('groups', invite.groupId);
    if (!group) throw new AppError(404, 'GROUP_NOT_FOUND', 'Group not found.');

    if (group.requireJoinApproval) {
      const req = await store.insert('group_join_requests', {
        groupId: group.id,
        userId,
        status: 'pending'
      });
      return { status: 'pending_approval', request: req };
    }
    const member = await store.insert('conversation_members', {
      conversationId: group.id,
      userId,
      role: GROUP_ROLES.MEMBER,
      unreadCount: 0,
      shareHistory: group.shareHistoryWithNewMembers !== false,
      joinedAt: new Date().toISOString()
    });
    if (emitToConversation) emitToConversation(group.id, WS_EVENTS.GROUP_MEMBER_ADDED, { groupId: group.id, userId });
    return { status: 'joined', member };
  }

  async function resolveJoinRequest(groupId, adminId, requestId, approve) {
    await assertAdmin(groupId, adminId);
    const req = await store.findById('group_join_requests', requestId);
    if (!req || req.groupId !== groupId) throw new AppError(404, 'REQUEST_NOT_FOUND', 'Join request not found.');
    await store.update('group_join_requests', requestId, { status: approve ? 'approved' : 'rejected' });
    if (approve) {
      return addMember(groupId, adminId, req.userId);
    }
    return { rejected: true };
  }

  async function setMemberTag(groupId, adminId, targetUserId, tag) {
    await assertAdmin(groupId, adminId);
    return store.upsert('member_tags', `${groupId}:${targetUserId}`, {
      id: `${groupId}:${targetUserId}`,
      groupId,
      userId: targetUserId,
      tag: String(tag || '').trim().slice(0, 32)
    });
  }

  return {
    getGroupWithDetails,
    assertAdmin,
    createGroup,
    updateGroup,
    updatePermissions,
    addMember,
    removeMember,
    setMemberRole,
    createInviteLink,
    joinViaInvite,
    resolveJoinRequest,
    setMemberTag
  };
}
