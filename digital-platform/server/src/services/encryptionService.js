import { AppError } from '../middleware/errorHandler.js';

/**
 * Key-bundle registry for device identity keys & prekeys (E2EE architecture).
 * Private keys NEVER leave the user's device / SecureStore.
 */
export function createEncryptionService({ store }) {
  async function publishDeviceBundle(userId, payload) {
    const { deviceId, identityKeyPublic, signedPreKeyPublic, signedPreKeySignature, oneTimePreKeys = [] } = payload;
    if (!deviceId || !identityKeyPublic || !signedPreKeyPublic) {
      throw new AppError(400, 'INVALID_KEY_BUNDLE', 'deviceId, identityKeyPublic, and signedPreKeyPublic are required.');
    }
    const id = `${userId}:${deviceId}`;
    const device = await store.upsert('encryption_devices', id, {
      id,
      userId,
      deviceId,
      identityKeyPublic,
      signedPreKeyPublic,
      signedPreKeySignature: signedPreKeySignature || null,
      protocol: 'signal-bundle-v1',
      status: 'pending_audit_verification'
    });

    for (const preKey of oneTimePreKeys.slice(0, 100)) {
      if (!preKey?.keyId || !preKey?.publicKey) continue;
      await store.upsert('encryption_prekeys', `${id}:${preKey.keyId}`, {
        id: `${id}:${preKey.keyId}`,
        userId,
        deviceId,
        keyId: preKey.keyId,
        publicKey: preKey.publicKey,
        consumed: false
      });
    }
    return device;
  }

  async function fetchUserKeyBundles(targetUserId) {
    const devices = await store.filter('encryption_devices', (d) => d.userId === targetUserId);
    const results = [];
    for (const d of devices) {
      const preKey = await store.findOne(
        'encryption_prekeys',
        (p) => p.userId === targetUserId && p.deviceId === d.deviceId && !p.consumed
      );
      if (preKey) {
        await store.update('encryption_prekeys', preKey.id, { consumed: true });
      }
      results.push({
        deviceId: d.deviceId,
        identityKeyPublic: d.identityKeyPublic,
        signedPreKeyPublic: d.signedPreKeyPublic,
        signedPreKeySignature: d.signedPreKeySignature,
        oneTimePreKey: preKey ? { keyId: preKey.keyId, publicKey: preKey.publicKey } : null
      });
    }
    return results;
  }

  return { publishDeviceBundle, fetchUserKeyBundles };
}
