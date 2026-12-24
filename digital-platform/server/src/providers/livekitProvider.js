import { AccessToken } from 'livekit-server-sdk';

export function createLiveKitProvider(env) {
  const isConfigured = Boolean(env.livekit?.url && env.livekit?.apiKey && env.livekit?.apiSecret);
  return {
    isConfigured,
    url: env.livekit?.url || '',
    async createParticipantToken({ roomName, identity, displayName, canPublish = true, canSubscribe = true }) {
      if (!isConfigured) {
        const err = new Error(
          'LiveKit SFU is not configured. Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET on the server.'
        );
        err.status = 503;
        throw err;
      }
      const token = new AccessToken(env.livekit.apiKey, env.livekit.apiSecret, {
        identity,
        name: displayName,
        ttl: '2h'
      });
      token.addGrant({
        roomJoin: true,
        room: roomName,
        canPublish,
        canSubscribe,
        canPublishData: true
      });
      return token.toJwt();
    }
  };
}
