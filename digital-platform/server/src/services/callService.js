import crypto from 'node:crypto';
import { WS_EVENTS } from '@digital/shared';
import { AppError } from '../middleware/errorHandler.js';

export function createCallService({ store, livekitProvider, emitToUsers }) {
  async function startCall(callerId, { conversationId = null, targetUserIds = [], kind = 'audio' }) {
    const roomName = `digital_${crypto.randomBytes(6).toString('hex')}`;
    const call = await store.insert('calls', {
      roomName,
      conversationId,
      hostId: callerId,
      kind: kind === 'video' ? 'video' : 'audio',
      status: 'ringing',
      startedAt: new Date().toISOString(),
      endedAt: null
    });

    await store.insert('call_participants', {
      callId: call.id,
      userId: callerId,
      role: 'host',
      status: 'joined',
      joinedAt: new Date().toISOString()
    });

    const callerProfile = await store.findById('user_profiles', callerId);
    let token = null;
    if (livekitProvider.isConfigured) {
      token = await livekitProvider.createParticipantToken({
        roomName,
        identity: callerId,
        displayName: callerProfile?.displayName || 'Caller'
      });
    }

    if (emitToUsers && targetUserIds.length > 0) {
      emitToUsers(targetUserIds, WS_EVENTS.CALL_INCOMING, {
        callId: call.id,
        roomName,
        kind: call.kind,
        callerId,
        callerName: callerProfile?.displayName || 'Caller'
      });
    }
    return { call, livekitUrl: livekitProvider.url, token, livekitConfigured: livekitProvider.isConfigured };
  }

  async function acceptCall(callId, userId) {
    const call = await store.findById('calls', callId);
    if (!call || call.status === 'ended') throw new AppError(404, 'CALL_NOT_FOUND', 'Call not active.');
    await store.update('calls', callId, { status: 'active' });
    await store.upsert('call_participants', `${callId}:${userId}`, {
      id: `${callId}:${userId}`,
      callId,
      userId,
      role: 'participant',
      status: 'joined',
      joinedAt: new Date().toISOString()
    });
    const profile = await store.findById('user_profiles', userId);
    const token = livekitProvider.isConfigured
      ? await livekitProvider.createParticipantToken({
          roomName: call.roomName,
          identity: userId,
          displayName: profile?.displayName || 'Participant'
        })
      : null;

    if (emitToUsers) {
      emitToUsers([call.hostId], WS_EVENTS.CALL_ACCEPTED, { callId, userId });
    }
    return { call, livekitUrl: livekitProvider.url, token, livekitConfigured: livekitProvider.isConfigured };
  }

  async function endCall(callId, userId) {
    const call = await store.findById('calls', callId);
    if (!call) throw new AppError(404, 'CALL_NOT_FOUND', 'Call not found.');
    const updated = await store.update('calls', callId, { status: 'ended', endedAt: new Date().toISOString() });
    const participants = await store.filter('call_participants', (p) => p.callId === callId);
    if (emitToUsers) {
      emitToUsers(
        participants.map((p) => p.userId).filter(Boolean),
        WS_EVENTS.CALL_ENDED,
        { callId, endedBy: userId }
      );
    }
    return updated;
  }

  async function createCallLink(hostId, { kind = 'video', requiresApproval = true, expiresHours = 24 }) {
    const code = crypto.randomBytes(8).toString('base64url');
    const roomName = `link_${code}`;
    const expiresAt = new Date(Date.now() + expiresHours * 3600_000).toISOString();
    return store.insert('call_links', {
      code,
      roomName,
      hostId,
      kind,
      requiresApproval: Boolean(requiresApproval),
      expiresAt,
      active: true,
      waitingGuests: []
    });
  }

  async function requestGuestJoin(code, guestName) {
    const link = await store.findOne('call_links', (l) => l.code === code && l.active);
    if (!link || new Date(link.expiresAt) <= new Date()) {
      throw new AppError(404, 'CALL_LINK_EXPIRED', 'Call link is invalid or expired.');
    }
    const guestId = `guest_${crypto.randomBytes(6).toString('hex')}`;
    const guestEntry = {
      guestId,
      displayName: String(guestName || 'Guest').trim().slice(0, 48),
      status: link.requiresApproval ? 'waiting' : 'approved',
      requestedAt: new Date().toISOString()
    };
    await store.update('call_links', link.id, (curr) => ({
      waitingGuests: [...(curr.waitingGuests || []), guestEntry]
    }));

    if (link.requiresApproval && emitToUsers) {
      emitToUsers([link.hostId], WS_EVENTS.CALL_WAITING, { linkId: link.id, code, guest: guestEntry });
      return { status: 'waiting_for_host', guestId, roomName: link.roomName };
    }
    const token = livekitProvider.isConfigured
      ? await livekitProvider.createParticipantToken({
          roomName: link.roomName,
          identity: guestId,
          displayName: guestEntry.displayName
        })
      : null;
    return { status: 'approved', guestId, roomName: link.roomName, livekitUrl: livekitProvider.url, token };
  }

  async function listCalls(userId) {
    const participations = await store.filter('call_participants', (p) => p.userId === userId);
    const callIds = new Set(participations.map((p) => p.callId));
    const all = await store.findAll('calls');
    return all
      .filter((c) => c.hostId === userId || callIds.has(c.id))
      .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));
  }

  return { startCall, acceptCall, endCall, createCallLink, requestGuestJoin, listCalls };
}
