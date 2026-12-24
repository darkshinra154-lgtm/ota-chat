import { create } from 'zustand';
import type { ConversationSummary, RemoteConfig, UserProfile, UserSettings } from '@digital/shared';
import { detectDeviceLocale, type LocaleCode } from '@/i18n';
import type { ThemeMode } from '@/theme';

export interface PendingOfflineMessage {
  clientMessageId: string;
  conversationId: string;
  body: string;
  type: string;
  createdAt: string;
}

interface AppState {
  initialized: boolean;
  user: UserProfile | null;
  settings: UserSettings | null;
  remoteConfig: RemoteConfig | null;
  locale: LocaleCode;
  languagePref: 'system' | 'ar' | 'en';
  themeMode: ThemeMode;
  accentColor: string;
  conversations: ConversationSummary[];
  drafts: Record<string, string>;
  pendingMessages: PendingOfflineMessage[];
  aiTypingConversations: Record<string, boolean>;
  otaReady: boolean;
  otaDismissed: boolean;

  setInitialized: (v: boolean) => void;
  setSession: (user: UserProfile | null, settings?: UserSettings | null) => void;
  setRemoteConfig: (cfg: RemoteConfig) => void;
  setLanguagePref: (pref: 'system' | 'ar' | 'en') => void;
  setThemeMode: (mode: ThemeMode) => void;
  setAccentColor: (color: string) => void;
  setConversations: (items: ConversationSummary[]) => void;
  setDraft: (conversationId: string, text: string) => void;
  enqueueOfflineMessage: (msg: PendingOfflineMessage) => void;
  removeOfflineMessage: (clientMessageId: string) => void;
  setAiTyping: (conversationId: string, isTyping: boolean) => void;
  setOtaReady: (ready: boolean) => void;
  dismissOtaBanner: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  initialized: false,
  user: null,
  settings: null,
  remoteConfig: null,
  locale: detectDeviceLocale(),
  languagePref: 'system',
  themeMode: 'system',
  accentColor: '#0F766E',
  conversations: [],
  drafts: {},
  pendingMessages: [],
  aiTypingConversations: {},
  otaReady: false,
  otaDismissed: false,

  setInitialized: (initialized) => set({ initialized }),
  setSession: (user, settings) =>
    set((s) => {
      const langPref = settings?.language || s.languagePref;
      const nextLocale = langPref === 'system' ? detectDeviceLocale() : langPref;
      return {
        user,
        settings: settings ?? s.settings,
        languagePref: langPref,
        locale: nextLocale,
        themeMode: (settings?.theme as ThemeMode) || s.themeMode,
        accentColor: settings?.accentColor || s.accentColor
      };
    }),
  setRemoteConfig: (remoteConfig) => set({ remoteConfig }),
  setLanguagePref: (languagePref) =>
    set({
      languagePref,
      locale: languagePref === 'system' ? detectDeviceLocale() : languagePref
    }),
  setThemeMode: (themeMode) => set({ themeMode }),
  setAccentColor: (accentColor) => set({ accentColor }),
  setConversations: (conversations) => set({ conversations }),
  setDraft: (conversationId, text) => set((s) => ({ drafts: { ...s.drafts, [conversationId]: text } })),
  enqueueOfflineMessage: (msg) => set((s) => ({ pendingMessages: [...s.pendingMessages, msg] })),
  removeOfflineMessage: (cid) => set((s) => ({ pendingMessages: s.pendingMessages.filter((m) => m.clientMessageId !== cid) })),
  setAiTyping: (conversationId, isTyping) =>
    set((s) => ({ aiTypingConversations: { ...s.aiTypingConversations, [conversationId]: isTyping } })),
  setOtaReady: (otaReady) => set({ otaReady }),
  dismissOtaBanner: () => set({ otaDismissed: true })
}));
