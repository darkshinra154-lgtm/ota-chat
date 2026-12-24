import { MOBILE_ENV } from '@/config/env';
import { getFreshAccessToken } from '@/services/supabase';
import type { ChatMessage, ConversationSummary, RemoteConfig, UserProfile, UserSettings } from '@digital/shared';

async function request<T>(path: string, options: RequestInit = {}, authRequired = true): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {})
  };
  if (authRequired) {
    const token = await getFreshAccessToken();
    if (!token) throw new Error('UNAUTHENTICATED');
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${MOBILE_ENV.apiUrl}/api${path}`, { ...options, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message =
      typeof data?.message === 'string'
        ? data.message
        : data?.message?.ar || data?.error || `HTTP ${res.status}`;
    const err = new Error(message) as Error & { status?: number; code?: string };
    err.status = res.status;
    err.code = data?.error;
    throw err;
  }
  return data as T;
}

export const DigitalApi = {
  getVersion: () => request<{ appVersion: string; apiVersion: string; runtimeVersion: string }>('/version', {}, false),
  getRemoteConfig: () => request<RemoteConfig>('/config/remote', {}, false),

  getMe: () => request<{ user: UserProfile; settings: UserSettings }>('/v1/me'),
  updateProfile: (patch: Partial<Pick<UserProfile, 'displayName' | 'username' | 'about' | 'avatarUrl'>>) =>
    request<UserProfile>('/v1/me/profile', { method: 'PATCH', body: JSON.stringify(patch) }),
  updateSettings: (patch: Partial<UserSettings>) =>
    request<UserSettings>('/v1/me/settings', { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteAccount: () => request<{ deleted: boolean }>('/v1/me', { method: 'DELETE' }),

  registerDevice: (payload: { deviceId: string; name: string; pushToken?: string; appVersion?: string; runtimeVersion?: string }) =>
    request('/v1/devices/register', { method: 'POST', body: JSON.stringify(payload) }),
  getLinkedDevices: () => request<any[]>('/v1/devices/linked'),
  linkDevice: (payload: { label: string; pairingCode: string; deviceType?: string }) =>
    request('/v1/devices/link', { method: 'POST', body: JSON.stringify(payload) }),
  unlinkDevice: (id: string) => request(`/v1/devices/linked/${id}`, { method: 'DELETE' }),

  searchUsers: (q: string) => request<any[]>(`/v1/users/search?q=${encodeURIComponent(q)}`),
  blockUser: (targetId: string) => request(`/v1/users/${targetId}/block`, { method: 'POST' }),
  unblockUser: (targetId: string) => request(`/v1/users/${targetId}/block`, { method: 'DELETE' }),

  publishKeyBundle: (payload: Record<string, unknown>) =>
    request('/v1/keys/publish', { method: 'POST', body: JSON.stringify(payload) }),
  uploadMedia: (payload: { fileName: string; mimeType: string; base64Data: string }) =>
    request<{ id: string; url: string; mimeType: string; sizeBytes: number }>('/v1/media/upload', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  listConversations: (filter = 'all') => request<ConversationSummary[]>(`/v1/conversations?filter=${filter}`),
  createDirectConversation: (targetUserId: string) =>
    request<any>('/v1/conversations/direct', { method: 'POST', body: JSON.stringify({ targetUserId }) }),
  getAiConversation: () => request<any>('/v1/conversations/ai', { method: 'POST' }),
  listMessages: (conversationId: string, params: { search?: string; filter?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.filter) qs.set('filter', params.filter);
    return request<ChatMessage[]>(`/v1/conversations/${conversationId}/messages?${qs.toString()}`);
  },
  sendMessage: (conversationId: string, payload: Partial<ChatMessage>) =>
    request<{ message: ChatMessage; duplicate: boolean; aiJob: any }>(`/v1/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  updateChatPrefs: (conversationId: string, patch: Record<string, unknown>) =>
    request(`/v1/conversations/${conversationId}/prefs`, { method: 'PATCH', body: JSON.stringify(patch) }),
  markRead: (conversationId: string) => request(`/v1/conversations/${conversationId}/read`, { method: 'POST' }),
  clearChat: (conversationId: string) => request(`/v1/conversations/${conversationId}/clear`, { method: 'POST' }),
  scheduleMessage: (conversationId: string, payload: { body: string; sendAt: string; timezone?: string }) =>
    request(`/v1/conversations/${conversationId}/schedule`, { method: 'POST', body: JSON.stringify(payload) }),
  listScheduled: () => request<any[]>('/v1/scheduled'),

  editMessage: (messageId: string, body: string) =>
    request<ChatMessage>(`/v1/messages/${messageId}`, { method: 'PATCH', body: JSON.stringify({ body }) }),
  deleteMessage: (messageId: string, forEveryone = false) =>
    request(`/v1/messages/${messageId}?forEveryone=${forEveryone}`, { method: 'DELETE' }),
  toggleReaction: (messageId: string, emoji: string) =>
    request<ChatMessage>(`/v1/messages/${messageId}/reaction`, { method: 'POST', body: JSON.stringify({ emoji }) }),
  pinMessage: (messageId: string, pinned: boolean) =>
    request<ChatMessage>(`/v1/messages/${messageId}/pin`, { method: 'POST', body: JSON.stringify({ pinned }) }),
  toggleStar: (messageId: string) => request<ChatMessage>(`/v1/messages/${messageId}/star`, { method: 'POST' }),

  createGroup: (payload: { name: string; description?: string; memberIds?: string[]; requireJoinApproval?: boolean }) =>
    request<any>('/v1/groups', { method: 'POST', body: JSON.stringify(payload) }),
  getGroup: (groupId: string) => request<any>(`/v1/groups/${groupId}`),
  updateGroup: (groupId: string, patch: Record<string, unknown>) =>
    request(`/v1/groups/${groupId}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  updateGroupPermissions: (groupId: string, patch: Record<string, unknown>) =>
    request(`/v1/groups/${groupId}/permissions`, { method: 'PATCH', body: JSON.stringify(patch) }),
  addGroupMember: (groupId: string, userId: string) =>
    request(`/v1/groups/${groupId}/members`, { method: 'POST', body: JSON.stringify({ userId }) }),
  removeGroupMember: (groupId: string, userId: string) =>
    request(`/v1/groups/${groupId}/members/${userId}`, { method: 'DELETE' }),
  setGroupRole: (groupId: string, userId: string, role: 'admin' | 'member') =>
    request(`/v1/groups/${groupId}/members/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  createGroupInvite: (groupId: string) => request<any>(`/v1/groups/${groupId}/invites`, { method: 'POST' }),
  resolveJoinRequest: (groupId: string, requestId: string, approve: boolean) =>
    request(`/v1/groups/${groupId}/requests/${requestId}`, { method: 'POST', body: JSON.stringify({ approve }) }),

  listCommunities: () => request<any[]>('/v1/communities'),
  createCommunity: (payload: { name: string; description?: string }) =>
    request<any>('/v1/communities', { method: 'POST', body: JSON.stringify(payload) }),
  updateCommunityAnnouncement: (id: string, text: string) =>
    request(`/v1/communities/${id}/announcement`, { method: 'PATCH', body: JSON.stringify({ text }) }),

  listChannels: (search = '') => request<any[]>(`/v1/channels?search=${encodeURIComponent(search)}`),
  createChannel: (payload: { name: string; handle: string; description?: string }) =>
    request<any>('/v1/channels', { method: 'POST', body: JSON.stringify(payload) }),
  toggleFollowChannel: (id: string) => request<{ isFollowing: boolean; followerCount: number }>(`/v1/channels/${id}/follow`, { method: 'POST' }),
  listChannelPosts: (id: string) => request<any[]>(`/v1/channels/${id}/posts`),
  createChannelPost: (id: string, payload: { body: string; pinned?: boolean }) =>
    request<any>(`/v1/channels/${id}/posts`, { method: 'POST', body: JSON.stringify(payload) }),

  listStatuses: () => request<any[]>('/v1/statuses'),
  createStatus: (payload: { type: 'text' | 'image' | 'video'; body: string; backgroundColor?: string; privacy?: string }) =>
    request<any>('/v1/statuses', { method: 'POST', body: JSON.stringify(payload) }),
  viewStatus: (id: string) => request(`/v1/statuses/${id}/view`, { method: 'POST' }),

  createPoll: (payload: { conversationId: string; question: string; options: string[]; allowMultiple?: boolean; anonymous?: boolean }) =>
    request<any>('/v1/polls', { method: 'POST', body: JSON.stringify(payload) }),
  votePoll: (pollId: string, optionIds: string[]) =>
    request<any>(`/v1/polls/${pollId}/vote`, { method: 'POST', body: JSON.stringify({ optionIds }) }),

  createEvent: (payload: { conversationId?: string; title: string; description?: string; startsAt: string; location?: string }) =>
    request<any>('/v1/events', { method: 'POST', body: JSON.stringify(payload) }),
  rsvpEvent: (eventId: string, response: 'going' | 'maybe' | 'not_going') =>
    request(`/v1/events/${eventId}/rsvp`, { method: 'POST', body: JSON.stringify({ response }) }),

  listCalls: () => request<any[]>('/v1/calls'),
  getIceServers: () => request<{ iceServers: Array<{ urls: string | string[] }>; mode: string }>('/v1/calls/ice-servers'),
  startCall: (payload: { conversationId?: string; targetUserIds?: string[]; kind: 'audio' | 'video' }) =>
    request<any>('/v1/calls', { method: 'POST', body: JSON.stringify(payload) }),
  acceptCall: (callId: string) => request<any>(`/v1/calls/${callId}/accept`, { method: 'POST' }),
  rejectCall: (callId: string) => request<any>(`/v1/calls/${callId}/reject`, { method: 'POST' }),
  endCall: (callId: string) => request<any>(`/v1/calls/${callId}/end`, { method: 'POST' }),
  createCallLink: (payload: { kind: 'audio' | 'video'; requiresApproval?: boolean }) =>
    request<any>('/v1/calls/links', { method: 'POST', body: JSON.stringify(payload) }),
  resolveGuestJoin: (code: string, guestId: string, approve: boolean) =>
    request<any>(`/v1/calls/links/${code}/guests/${guestId}`, { method: 'POST', body: JSON.stringify({ approve }) }),

  listAiMemory: () => request<any[]>('/v1/ai/memory'),
  saveAiMemory: (content: string) => request<any>('/v1/ai/memory', { method: 'POST', body: JSON.stringify({ content }) }),
  clearAiMemory: () => request('/v1/ai/memory', { method: 'DELETE' }),

  submitReport: (payload: { targetType: 'user' | 'group' | 'channel' | 'community' | 'problem'; targetId: string; reason: string }) =>
    request('/v1/reports', { method: 'POST', body: JSON.stringify(payload) })
};
