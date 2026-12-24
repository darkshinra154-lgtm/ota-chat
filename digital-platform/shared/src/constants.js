export const APP_BRAND = {
  id: 'digital',
  nameEn: 'Digital',
  nameAr: 'ديجيتال',
  bundleId: 'com.digital.messaging',
  scheme: 'digitalapp',
  apiVersion: 'v1',
  runtimeVersion: '1.0.0',
  minSupportedAppVersion: '1.0.0'
};

export const AI_ASSISTANT_ENTITY = {
  id: 'entity_digital_ai',
  username: 'ai',
  aliases: ['ai', 'meta_ai', 'digital_ai'],
  displayNameAr: 'مساعد ديجيتال الذكي',
  displayNameEn: 'Digital AI',
  badge: 'AI',
  isSystemBot: true
};

export const USER_ROLES = Object.freeze({
  USER: 'user',
  MODERATOR: 'moderator',
  OWNER: 'owner',
  BOT: 'bot'
});

export const ACCOUNT_STATUS = Object.freeze({
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  BANNED: 'banned',
  DELETED: 'deleted'
});

export const GROUP_ROLES = Object.freeze({
  OWNER: 'owner',
  ADMIN: 'admin',
  MEMBER: 'member'
});

export const MESSAGE_TYPES = Object.freeze({
  TEXT: 'text',
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
  VOICE: 'voice',
  DOCUMENT: 'document',
  CONTACT: 'contact',
  LOCATION: 'location',
  LIVE_LOCATION: 'live_location',
  GIF: 'gif',
  STICKER: 'sticker',
  POLL: 'poll',
  EVENT: 'event',
  CALL_LOG: 'call_log',
  SYSTEM: 'system',
  AI_RESPONSE: 'ai_response'
});

export const MESSAGE_STATUS = Object.freeze({
  PENDING: 'pending',
  SENDING: 'sending',
  SENT: 'sent',
  DELIVERED: 'delivered',
  READ: 'read',
  FAILED: 'failed'
});

export const CONVERSATION_TYPES = Object.freeze({
  DIRECT: 'direct',
  GROUP: 'group',
  AI: 'ai'
});

export const PRIVACY_SCOPES = Object.freeze({
  EVERYONE: 'everyone',
  CONTACTS: 'contacts',
  NOBODY: 'nobody'
});

export const DISAPPEARING_DURATIONS_SEC = Object.freeze({
  OFF: 0,
  DAY_1: 86400,
  DAYS_7: 604800,
  DAYS_90: 7776000
});

export const AI_PROVIDERS = Object.freeze({
  GEMINI: 'gemini',
  META_LLAMA: 'meta_llama',
  CUSTOM_OPENAI: 'custom_openai'
});

export const WS_EVENTS = Object.freeze({
  MESSAGE_NEW: 'message:new',
  MESSAGE_DELIVERED: 'message:delivered',
  MESSAGE_READ: 'message:read',
  MESSAGE_EDITED: 'message:edited',
  MESSAGE_DELETED: 'message:deleted',
  MESSAGE_REACTION: 'message:reaction',
  USER_ONLINE: 'user:online',
  USER_OFFLINE: 'user:offline',
  CHAT_TYPING: 'chat:typing',
  CHAT_UPDATED: 'chat:updated',
  GROUP_MEMBER_ADDED: 'group:member_added',
  GROUP_MEMBER_REMOVED: 'group:member_removed',
  GROUP_UPDATED: 'group:updated',
  GROUP_MENTION: 'group:mention',
  AI_REQUEST: 'ai:request',
  AI_TYPING: 'ai:typing',
  AI_RESPONSE: 'ai:response',
  AI_ERROR: 'ai:error',
  CALL_INCOMING: 'call:incoming',
  CALL_ACCEPTED: 'call:accepted',
  CALL_REJECTED: 'call:rejected',
  CALL_ENDED: 'call:ended',
  CALL_WAITING: 'call:waiting',
  CALL_UPDATED: 'call:updated',
  STATUS_NEW: 'status:new',
  CHANNEL_POST: 'channel:post',
  NOTIFICATION_NEW: 'notification:new',
  CONFIG_UPDATED: 'config:updated'
});

export const DEFAULT_FEATURE_FLAGS = Object.freeze({
  messaging: true,
  groups: true,
  communities: true,
  channels: true,
  statuses: true,
  polls: true,
  events: true,
  scheduledMessages: true,
  calls: true,
  guestCallLinks: true,
  aiAssistant: true,
  aiGroupMentions: true,
  aiWebSearch: false,
  aiImageGeneration: false,
  e2eeKeyExchange: true,
  voiceTranscription: true,
  linkedDevices: true,
  maintenanceMode: false
});

export const DEFAULT_LIMITS = Object.freeze({
  maxMessageLength: 8000,
  maxUploadBytes: 25 * 1024 * 1024,
  maxGroupMembers: 1024,
  maxPinnedMessagesPerChat: 10,
  statusExpiryHours: 24,
  aiRequestsPerUserPerMinute: 12,
  aiRequestsPerUserPerDay: 200,
  maxScheduledPerUser: 50,
  supportedMediaTypes: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/quicktime',
    'audio/mpeg',
    'audio/mp4',
    'audio/ogg',
    'audio/wav',
    'application/pdf',
    'application/zip',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
});
