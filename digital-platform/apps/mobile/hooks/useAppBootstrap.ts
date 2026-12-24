import { useEffect } from 'react';
import { WS_EVENTS } from '@digital/shared';
import { getSupabaseClient } from '@/services/supabase';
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

    async function hydrateSession(hasSession: boolean, cachedPending: any[]) {
      if (!hasSession) {
        disconnectSocket();
        setSession(null, null);
        if (active) setInitialized(true);
        return;
      }
      try {
        const { user, settings } = await DigitalApi.getMe();
        if (!active) return;
        setSession(user, settings);

        const pushToken = await registerForPushNotificationsAsync();
        await DigitalApi.registerDevice({
          deviceId: `android_${user.id}`,
          name: 'Android App',
          pushToken: pushToken || undefined,
          appVersion: '1.0.0',
          runtimeVersion: '1.0.0'
        }).catch(() => {});

        const socket = await connectSocket();
        if (socket) {
          socket.on(WS_EVENTS.CONFIG_UPDATED, (cfg) => setRemoteConfig(cfg));
          socket.on(WS_EVENTS.AI_TYPING, ({ conversationId, isTyping }) => setAiTyping(conversationId, isTyping));
          socket.on(WS_EVENTS.MESSAGE_NEW, () => {
            DigitalApi.listConversations().then(setConversations).catch(() => {});
          });
        }

        for (const pending of cachedPending || []) {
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
    }

    let unsubscribe: (() => void) | undefined;
    (async () => {
      const cached = await loadOfflineCache();
      if (active && cached.cachedConversations?.length) {
        setConversations(cached.cachedConversations);
      }

      DigitalApi.getRemoteConfig()
        .then((cfg) => active && setRemoteConfig(cfg))
        .catch(() => {});

      checkAndFetchOtaUpdate()
        .then((res) => {
          if (active && res.downloaded) setOtaReady(true);
        })
        .catch(() => {});

      const sb = getSupabaseClient();
      if (!sb) {
        if (active) setInitialized(true);
        return;
      }

      const { data: initial } = await sb.auth.getSession();
      await hydrateSession(Boolean(initial.session), cached.pendingMessages || []);

      const { data: listener } = sb.auth.onAuthStateChange((_event, session) => {
        hydrateSession(Boolean(session), cached.pendingMessages || []);
      });
      unsubscribe = () => listener.subscription.unsubscribe();
    })();

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    saveOfflineCache({ drafts, pendingMessages, cachedConversations: conversations });
  }, [drafts, pendingMessages, conversations]);
}
