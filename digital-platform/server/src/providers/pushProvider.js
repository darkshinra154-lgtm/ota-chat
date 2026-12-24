/**
 * Push notification dispatcher (Expo Push Service / FCM compatible).
 * Server-side only — never uses local notifications as a substitute.
 */
export function createPushProvider(env) {
  return {
    isConfigured: Boolean(env.expoAccessToken || env.firebase?.projectId),
    async sendToTokens(tokens, payload) {
      const unique = [...new Set((tokens || []).filter(Boolean))];
      if (unique.length === 0) return { sent: 0, skipped: true };

      const messages = unique.map((to) => ({
        to,
        title: payload.title,
        body: payload.body,
        data: payload.data || {},
        sound: payload.sound === false ? null : 'default',
        channelId: payload.channelId || 'messages',
        priority: payload.priority || 'high'
      }));

      if (env.nodeEnv === 'test') {
        return { sent: messages.length, testMode: true };
      }

      const headers = {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      };
      if (env.expoAccessToken) {
        headers.Authorization = `Bearer ${env.expoAccessToken}`;
      }

      const res = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers,
        body: JSON.stringify(messages)
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Push dispatch failed (${res.status}): ${text.slice(0, 200)}`);
      }
      return { sent: messages.length, result: await res.json() };
    }
  };
}
