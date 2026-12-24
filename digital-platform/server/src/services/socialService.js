import crypto from 'node:crypto';
import { WS_EVENTS } from '@digital/shared';
import { AppError } from '../middleware/errorHandler.js';

export function createSocialService({ store, emitGlobal }) {
  // ---------------- Communities ----------------
  async function createCommunity(ownerId, { name, description = '', avatarUrl = null }) {
    if (!String(name || '').trim()) throw new AppError(400, 'NAME_REQUIRED', 'Community name is required.');
    return store.insert('communities', {
      name: String(name).trim(),
      description: String(description).trim(),
      avatarUrl,
      ownerId,
      adminIds: [ownerId],
      memberIds: [ownerId],
      announcementText: '',
      inviteCode: crypto.randomBytes(8).toString('base64url')
    });
  }

  async function listCommunities(userId) {
    const all = await store.findAll('communities');
    const links = await store.findAll('community_groups');
    return all
      .filter((c) => (c.memberIds || []).includes(userId) || c.isPublic)
      .map((c) => ({
        ...c,
        groupIds: links.filter((l) => l.communityId === c.id).map((l) => l.groupId)
      }));
  }

  async function linkGroupToCommunity(communityId, actorId, groupId) {
    const community = await store.findById('communities', communityId);
    if (!community) throw new AppError(404, 'COMMUNITY_NOT_FOUND', 'Community not found.');
    if (!(community.adminIds || []).includes(actorId)) {
      throw new AppError(403, 'ADMIN_REQUIRED', 'Community admin privileges required.');
    }
    return store.upsert('community_groups', `${communityId}:${groupId}`, {
      id: `${communityId}:${groupId}`,
      communityId,
      groupId
    });
  }

  async function updateCommunityAnnouncement(communityId, actorId, text) {
    const community = await store.findById('communities', communityId);
    if (!community) throw new AppError(404, 'COMMUNITY_NOT_FOUND', 'Community not found.');
    if (!(community.adminIds || []).includes(actorId)) {
      throw new AppError(403, 'ADMIN_REQUIRED', 'Community admin privileges required.');
    }
    return store.update('communities', communityId, { announcementText: String(text || '').trim() });
  }

  // ---------------- Channels ----------------
  async function createChannel(ownerId, { name, description = '', handle, avatarUrl = null }) {
    if (!String(name || '').trim()) throw new AppError(400, 'NAME_REQUIRED', 'Channel name is required.');
    const cleanHandle = String(handle || name)
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 32) || `ch_${Date.now().toString(36)}`;
    const dup = await store.findOne('channels', (c) => c.handle === cleanHandle);
    if (dup) throw new AppError(409, 'HANDLE_TAKEN', 'Channel handle is already taken.');

    const ch = await store.insert('channels', {
      name: String(name).trim(),
      description: String(description).trim(),
      handle: cleanHandle,
      avatarUrl,
      ownerId,
      adminIds: [ownerId],
      isVerified: false,
      followerCount: 1
    });
    await store.upsert('channel_followers', `${ch.id}:${ownerId}`, {
      id: `${ch.id}:${ownerId}`,
      channelId: ch.id,
      userId: ownerId
    });
    return ch;
  }

  async function listChannels(userId, { search = '' } = {}) {
    let channels = await store.findAll('channels');
    if (search) {
      const q = search.toLowerCase();
      channels = channels.filter(
        (c) => c.name.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q)
      );
    }
    const follows = await store.filter('channel_followers', (f) => f.userId === userId);
    const followedSet = new Set(follows.map((f) => f.channelId));
    // Privacy: NEVER expose subscriber identities to regular users
    return channels.map((c) => ({
      id: c.id,
      name: c.name,
      handle: c.handle,
      description: c.description,
      avatarUrl: c.avatarUrl,
      isVerified: Boolean(c.isVerified),
      followerCount: c.followerCount || 0,
      isFollowing: followedSet.has(c.id),
      isAdmin: (c.adminIds || []).includes(userId),
      createdAt: c.createdAt
    }));
  }

  async function toggleFollowChannel(channelId, userId) {
    const ch = await store.findById('channels', channelId);
    if (!ch) throw new AppError(404, 'CHANNEL_NOT_FOUND', 'Channel not found.');
    const followId = `${channelId}:${userId}`;
    const existing = await store.findById('channel_followers', followId);
    if (existing) {
      await store.remove('channel_followers', followId);
      const count = await store.count('channel_followers', (f) => f.channelId === channelId);
      await store.update('channels', channelId, { followerCount: count });
      return { isFollowing: false, followerCount: count };
    }
    await store.insert('channel_followers', { id: followId, channelId, userId });
    const count = await store.count('channel_followers', (f) => f.channelId === channelId);
    await store.update('channels', channelId, { followerCount: count });
    return { isFollowing: true, followerCount: count };
  }

  async function createChannelPost(channelId, actorId, { body, attachments = [], pinned = false, scheduledFor = null }) {
    const ch = await store.findById('channels', channelId);
    if (!ch) throw new AppError(404, 'CHANNEL_NOT_FOUND', 'Channel not found.');
    if (!(ch.adminIds || []).includes(actorId)) {
      throw new AppError(403, 'ADMIN_REQUIRED', 'Only channel admins can post.');
    }
    const post = await store.insert('channel_posts', {
      channelId,
      authorId: actorId,
      body: String(body || '').trim(),
      attachments,
      isPinned: Boolean(pinned),
      reactions: {},
      viewsCount: 0,
      scheduledFor: scheduledFor || null,
      status: scheduledFor ? 'scheduled' : 'published'
    });
    if (!scheduledFor && emitGlobal) {
      emitGlobal(WS_EVENTS.CHANNEL_POST, { channelId, post });
    }
    return post;
  }

  async function listChannelPosts(channelId) {
    const posts = await store.filter(
      'channel_posts',
      (p) => p.channelId === channelId && p.status === 'published'
    );
    return posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  // ---------------- Statuses / Updates ----------------
  async function createStatus(userId, { type = 'text', body = '', mediaUrl = null, backgroundColor = '#0F766E', privacy = 'everyone', expiresHours = 24 }) {
    const expiresAt = new Date(Date.now() + expiresHours * 3600_000).toISOString();
    const status = await store.insert('statuses', {
      userId,
      type,
      body: String(body || '').trim(),
      mediaUrl,
      backgroundColor,
      privacy,
      expiresAt,
      likesCount: 0
    });
    if (emitGlobal) emitGlobal(WS_EVENTS.STATUS_NEW, { userId, statusId: status.id, expiresAt });
    return status;
  }

  async function listActiveStatuses() {
    const now = Date.now();
    const statuses = await store.filter('statuses', (s) => new Date(s.expiresAt).getTime() > now);
    const profiles = await store.findAll('user_profiles');
    const pMap = new Map(profiles.map((p) => [p.userId, p]));
    const views = await store.findAll('status_views');
    return statuses
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((s) => ({
        ...s,
        authorName: pMap.get(s.userId)?.displayName || 'مستخدم',
        authorAvatar: pMap.get(s.userId)?.avatarUrl || null,
        viewsCount: views.filter((v) => v.statusId === s.id).length
      }));
  }

  async function viewStatus(statusId, viewerId) {
    const status = await store.findById('statuses', statusId);
    if (!status) throw new AppError(404, 'STATUS_NOT_FOUND', 'Status not found.');
    return store.upsert('status_views', `${statusId}:${viewerId}`, {
      id: `${statusId}:${viewerId}`,
      statusId,
      viewerId,
      viewedAt: new Date().toISOString()
    });
  }

  // ---------------- Polls ----------------
  async function createPoll(creatorId, { conversationId, question, options = [], allowMultiple = false, anonymous = false, endsAt = null }) {
    if (!String(question || '').trim() || !Array.isArray(options) || options.length < 2) {
      throw new AppError(400, 'INVALID_POLL', 'Poll requires a question and at least 2 options.');
    }
    const poll = await store.insert('polls', {
      conversationId,
      creatorId,
      question: String(question).trim(),
      allowMultiple: Boolean(allowMultiple),
      anonymous: Boolean(anonymous),
      endsAt: endsAt || null,
      closed: false
    });
    const createdOptions = [];
    for (const text of options.slice(0, 12)) {
      createdOptions.push(
        await store.insert('poll_options', {
          pollId: poll.id,
          text: String(text).trim()
        })
      );
    }
    return { ...poll, options: createdOptions, votes: [] };
  }

  async function votePoll(pollId, userId, optionIds = []) {
    const poll = await store.findById('polls', pollId);
    if (!poll) throw new AppError(404, 'POLL_NOT_FOUND', 'Poll not found.');
    if (poll.closed || (poll.endsAt && new Date(poll.endsAt) <= new Date())) {
      throw new AppError(400, 'POLL_CLOSED', 'This poll is closed.');
    }
    const selected = poll.allowMultiple ? [...new Set(optionIds)] : optionIds.slice(0, 1);
    await store.removeWhere('poll_votes', (v) => v.pollId === pollId && v.userId === userId);
    for (const optionId of selected) {
      await store.insert('poll_votes', { pollId, optionId, userId });
    }
    return getPollResults(pollId, userId);
  }

  async function getPollResults(pollId, requesterId) {
    const poll = await store.findById('polls', pollId);
    if (!poll) throw new AppError(404, 'POLL_NOT_FOUND', 'Poll not found.');
    const options = await store.filter('poll_options', (o) => o.pollId === pollId);
    const votes = await store.filter('poll_votes', (v) => v.pollId === pollId);
    return {
      ...poll,
      options: options.map((o) => {
        const optionVotes = votes.filter((v) => v.optionId === o.id);
        return {
          ...o,
          count: optionVotes.length,
          selectedByMe: optionVotes.some((v) => v.userId === requesterId),
          voterIds: poll.anonymous ? [] : optionVotes.map((v) => v.userId)
        };
      }),
      totalVotes: votes.length
    };
  }

  // ---------------- Events (with public Guest RSVP link) ----------------
  async function createEvent(creatorId, payload) {
    if (!String(payload.title || '').trim() || !payload.startsAt) {
      throw new AppError(400, 'INVALID_EVENT', 'Event title and start time are required.');
    }
    const inviteCode = crypto.randomBytes(6).toString('base64url');
    return store.insert('events', {
      conversationId: payload.conversationId || null,
      creatorId,
      title: String(payload.title).trim(),
      description: String(payload.description || '').trim(),
      startsAt: payload.startsAt,
      location: payload.location || '',
      mapUrl: payload.mapUrl || '',
      callLinkCode: payload.callLinkCode || null,
      inviteCode,
      cancelled: false
    });
  }

  async function respondToEvent(eventId, { userId = null, guestName = null, response }) {
    const event = await store.findById('events', eventId);
    if (!event || event.cancelled) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found or cancelled.');
    if (!['going', 'maybe', 'not_going'].includes(response)) {
      throw new AppError(400, 'INVALID_RSVP', 'Response must be going, maybe, or not_going.');
    }
    const key = userId ? `${eventId}:u:${userId}` : `${eventId}:g:${String(guestName || 'guest').toLowerCase()}`;
    return store.upsert('event_responses', key, {
      id: key,
      eventId,
      userId,
      guestName: userId ? null : String(guestName || 'Guest').slice(0, 60),
      response
    });
  }

  async function getEventByInviteCode(code) {
    const event = await store.findOne('events', (e) => e.inviteCode === code);
    if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event invite not found.');
    const responses = await store.filter('event_responses', (r) => r.eventId === event.id);
    return {
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        startsAt: event.startsAt,
        location: event.location,
        mapUrl: event.mapUrl,
        cancelled: event.cancelled,
        inviteCode: event.inviteCode
      },
      summary: {
        going: responses.filter((r) => r.response === 'going').length,
        maybe: responses.filter((r) => r.response === 'maybe').length,
        not_going: responses.filter((r) => r.response === 'not_going').length
      }
    };
  }

  return {
    createCommunity,
    listCommunities,
    linkGroupToCommunity,
    updateCommunityAnnouncement,
    createChannel,
    listChannels,
    toggleFollowChannel,
    createChannelPost,
    listChannelPosts,
    createStatus,
    listActiveStatuses,
    viewStatus,
    createPoll,
    votePoll,
    getPollResults,
    createEvent,
    respondToEvent,
    getEventByInviteCode
  };
}
