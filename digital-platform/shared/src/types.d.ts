export type SupportedLocale = 'ar' | 'en';
export type UserRole = 'user' | 'moderator' | 'owner' | 'bot';
export type AccountStatus = 'active' | 'suspended' | 'banned' | 'deleted';
export type GroupRole = 'owner' | 'admin' | 'member';
export type ConversationType = 'direct' | 'group' | 'ai';
export type MessageStatus = 'pending' | 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
export type MessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'voice'
  | 'document'
  | 'contact'
  | 'location'
  | 'live_location'
  | 'gif'
  | 'sticker'
  | 'poll'
  | 'event'
  | 'call_log'
  | 'system'
  | 'ai_response';

export interface UserProfile {
  id: string;
  supabaseUid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  about: string;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  lastSeenAt: string | null;
  isOnline?: boolean;
}

export interface PrivacySettings {
  lastSeen: 'everyone' | 'contacts' | 'nobody';
  online: 'everyone' | 'contacts' | 'nobody';
  profilePhoto: 'everyone' | 'contacts' | 'nobody';
  about: 'everyone' | 'contacts' | 'nobody';
  status: 'everyone' | 'contacts' | 'nobody';
  readReceipts: boolean;
  groups: 'everyone' | 'contacts' | 'nobody';
  silenceUnknownCallers: boolean;
}

export interface UserSettings {
  userId: string;
  theme: 'system' | 'light' | 'dark';
  accentColor: string;
  fontSize: 'small' | 'medium' | 'large';
  language: 'system' | 'ar' | 'en';
  chatWallpaper: string | null;
  autoDownloadMedia: 'wifi' | 'always' | 'never';
  notifications: {
    messages: boolean;
    groups: boolean;
    channels: boolean;
    calls: boolean;
    sound: boolean;
    vibration: boolean;
  };
  privacy: PrivacySettings;
}

export interface MessageMention {
  type: 'user' | 'all' | 'ai';
  entityId: string;
  displayText: string;
}

export interface MessageAttachment {
  id: string;
  kind: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  fileName?: string;
  durationSec?: number;
  waveform?: number[];
  width?: number;
  height?: number;
  isHd?: boolean;
  transcript?: string | null;
}

export interface ChatMessage {
  id: string;
  clientMessageId: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  senderIsAi?: boolean;
  type: MessageType;
  body: string;
  mentions: MessageMention[];
  attachments: MessageAttachment[];
  replyToMessageId: string | null;
  forwardedFromId: string | null;
  isPinned: boolean;
  pinnedUntil: string | null;
  isStarredBy: string[];
  isViewOnce: boolean;
  viewedBy: string[];
  expiresAt: string | null;
  reactions: Record<string, string[]>;
  status: MessageStatus;
  editedAt: string | null;
  deletedForEveryone: boolean;
  deletedForUserIds: string[];
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationSummary {
  id: string;
  type: ConversationType;
  title: string;
  avatarUrl: string | null;
  description?: string;
  memberIds: string[];
  unreadCount: number;
  isPinned: boolean;
  isArchived: boolean;
  isMuted: boolean;
  isLocked: boolean;
  disappearingSeconds: number;
  lastMessage: ChatMessage | null;
  draftText?: string;
  updatedAt: string;
}

export interface RemoteConfig {
  appVersion: string;
  apiVersion: string;
  minSupportedAppVersion: string;
  runtimeVersion: string;
  maintenanceMode: boolean;
  announcement: { ar: string; en: string } | null;
  featureFlags: Record<string, boolean>;
  limits: {
    maxMessageLength: number;
    maxUploadBytes: number;
    maxGroupMembers: number;
    maxPinnedMessagesPerChat: number;
    statusExpiryHours: number;
    aiRequestsPerUserPerMinute: number;
    aiRequestsPerUserPerDay: number;
    supportedMediaTypes: string[];
  };
  ai: {
    enabled: boolean;
    activeProvider: 'gemini' | 'meta_llama' | 'custom_openai';
    activeModel: string;
    assistantEntityId: string;
    assistantHandle: string;
  };
}
