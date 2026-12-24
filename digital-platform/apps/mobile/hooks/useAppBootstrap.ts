import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { WS_EVENTS } from '@digital/shared';
import { getFirebaseAuth } from '@/services/firebase';
import { DigitalApi } from '@/services/api';
import { connectSocket, disconnectSocket } from '@/services/socket';
import { checkAndFetchOtaUpdate } from '@/services/updates';
import { registerForPushNotificationsAsync } from '@/services/notifications';
import { loadOfflineCache, saveOfflineCache } from '@/services/storage';
import { applyDirectionForLocale } from '@/i18n';
import { useAppStore } from '@/stores/appStore';

export function useAppBootstrap() {
  const {
    locale,
    drafts,
    pendingMessages,
    conversations,
    setInitialized,
    setSession,
    setRemoteConfig,
    setConversations,
    setAiTyping,
    setOtaReady,
    removeOfflineMessage
  } = useAppStore();

  useEffect(() => {
    applyDirectionForLocale(locale);
  }, [locale]);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      // 1. Load offline cache immediately
      const cached = await loadOfflineCache();
      if (active && cached.cachedConversations?.length) {
        setConversations(cached.cachedConversations);
      }

      // 2. Pull server Remote Config (feature flags, maintenance, AI config) without APK update
      DigitalApi.getRemoteConfig()
        .then((cfg) => active && setRemoteConfig(cfg))
        .catch(() => {});

      // 3. Check compatible EAS Update (OTA) on load
      checkAndFetchOtaUpdate()
        .then((res) => {
          if (active && res.downloaded) setOtaReady(true);
        })
        .catch(() => {});

      // 4. Listen to Firebase Auth state
      const auth = getFirebaseAuth();
      if (!auth) {
        if (active) setInitialized(true);
        return;
      }

      return onAuthStateChanged(auth, async (fbUser) => {
        if (!active) return;
        if (!fbUser) {
          disconnectSocket();
          setSession(null, null);
          setInitialized(true);
          return;
        }
        try {
          const { user, settings } = await DigitalApi.getMe();
          if (!active) return;
          setSession(user, settings);

          // Register device & push token
          const pushToken = await registerForPushNotificationsAsync();
          await DigitalApi.registerDevice({
            deviceId: `android_${user.id}`,
            name: 'Android App',
            pushToken: pushToken || undefined,
            appVersion: '1.0.0',
            runtimeVersion: '1.0.0'
          }).catch(() => {});

          // Connect WebSocket for real-time updates
          const socket = await connectSocket();
          if (socket) {
            socket.on(WS_EVENTS.CONFIG_UPDATED, (cfg) => setRemoteConfig(cfg));
            socket.on(WS_EVENTS.AI_TYPING, ({ conversationId, isTyping }) => setAiTyping(conversationId, isTyping));
            socket.on(WS_EVENTS.MESSAGE_NEW, () => {
              DigitalApi.listConversations().then(setConversations).catch(() => {});
            });
          }

          // Flush pending offline queue (idempotent via clientMessageId)
          for (const pending of cached.pendingMessages || []) {
            try {
              await DigitalApi.sendMessage(pending.conversationId, {
                clientMessageId: pending.clientMessageId,
                body: pending.body,
                type: pending.type as any
              });
              removeOfflineMessage(pending.clientMessageId);
            } catch {
              break;
            }
          }

          const list = await DigitalApi.listConversations().catch(() => []);
          if (active) setConversations(list);
        } catch {
          setSession(null, null);
        } finally {
          if (active) setInitialized(true);
        }
      });
    }

    let unsubscribe: (() => void) | undefined;
    bootstrap().then((unsub) => {
      if (typeof unsub === 'function') unsubscribe = unsub;
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    saveOfflineCache({ drafts, pendingMessages, cachedConversations: conversations });
  }, [drafts, pendingMessages, conversations]);
}
