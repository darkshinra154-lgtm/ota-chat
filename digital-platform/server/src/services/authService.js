import { ACCOUNT_STATUS, USER_ROLES } from '@digital/shared';
import { AppError } from '../middleware/errorHandler.js';

export function createAuthService({ store, env }) {
  function defaultSettings(userId) {
    return {
      id: userId,
      userId,
      theme: 'system',
      accentColor: '#0F766E',
      fontSize: 'medium',
      language: 'system',
      chatWallpaper: null,
      autoDownloadMedia: 'wifi',
      notifications: {
        messages: true,
        groups: true,
        channels: true,
        calls: true,
        sound: true,
        vibration: true
      },
      privacy: {
        lastSeen: 'everyone',
        online: 'everyone',
        profilePhoto: 'everyone',
        about: 'everyone',
        status: 'everyone',
        readReceipts: true,
        groups: 'everyone',
        silenceUnknownCallers: false
      }
    };
  }

  async function buildUsername(email, preferred) {
    const base = String(preferred || email.split('@')[0] || 'user')
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 18) || 'user';
    const existing = await store.findOne('user_profiles', (p) => p.username === base);
    if (!existing) return base;
    let suffix = 1;
    while (suffix < 1000) {
      const candidate = `${base}${suffix}`;
      const taken = await store.findOne('user_profiles', (p) => p.username === candidate);
      if (!taken) return candidate;
      suffix += 1;
    }
    return `${base}_${Date.now().toString(36)}`;
  }

  async function syncAuthenticatedUser(decoded) {
    const email = String(decoded.email).toLowerCase();
    const isOwnerEmail = env.ownerEmails.includes(email);
    const verified = Boolean(decoded.emailVerified ?? decoded.email_verified);
    let user = await store.findOne(
      'users',
      (u) => u.supabaseUid === decoded.uid
    );

    if (!user) {
      const userId = store.newId('usr');
      user = await store.insert('users', {
        id: userId,
        supabaseUid: decoded.uid,
        email,
        emailVerified: verified,
        role: isOwnerEmail ? USER_ROLES.OWNER : USER_ROLES.USER,
        status: ACCOUNT_STATUS.ACTIVE,
        lastSeenAt: new Date().toISOString()
      });

      const username = await buildUsername(email, decoded.name);
      await store.insert('user_profiles', {
        id: userId,
        userId,
        displayName: decoded.name || email.split('@')[0],
        username,
        avatarUrl: decoded.picture || null,
        about: 'أستخدم تطبيق ديجيتال'
      });

      await store.insert('user_settings', defaultSettings(userId));
    } else {
      const updates = {
        supabaseUid: decoded.uid,
        email,
        emailVerified: verified,
        lastSeenAt: new Date().toISOString()
      };
      // Owner role is strictly server-controlled via OWNER_EMAILS or existing DB role
      if (isOwnerEmail && user.role !== USER_ROLES.OWNER) {
        updates.role = USER_ROLES.OWNER;
      }
      user = await store.update('users', user.id, updates);
    }

    const profile = await store.findById('user_profiles', user.id);
    return {
      ...user,
      displayName: profile?.displayName || email.split('@')[0],
      username: profile?.username || '',
      avatarUrl: profile?.avatarUrl || null,
      about: profile?.about || ''
    };
  }

  async function getFullProfile(userId) {
    const user = await store.findById('users', userId);
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
    const profile = await store.findById('user_profiles', userId);
    const settings = (await store.findById('user_settings', userId)) || defaultSettings(userId);
    return {
      user: {
        ...user,
        displayName: profile?.displayName || '',
        username: profile?.username || '',
        avatarUrl: profile?.avatarUrl || null,
        about: profile?.about || ''
      },
      settings
    };
  }

  async function updateProfile(userId, patch) {
    const profile = await store.findById('user_profiles', userId);
    if (!profile) throw new AppError(404, 'USER_NOT_FOUND', 'Profile not found');
    const next = {};
    if (patch.displayName !== undefined) next.displayName = String(patch.displayName).trim().slice(0, 60);
    if (patch.about !== undefined) next.about = String(patch.about).trim().slice(0, 240);
    if (patch.avatarUrl !== undefined) next.avatarUrl = patch.avatarUrl || null;
    if (patch.username !== undefined) {
      const normalized = String(patch.username).trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (normalized.length < 3) {
        throw new AppError(400, 'INVALID_USERNAME', 'Username must be at least 3 characters (letters, digits, underscore).');
      }
      const conflict = await store.findOne('user_profiles', (p) => p.username === normalized && p.userId !== userId);
      if (conflict) {
        throw new AppError(409, 'USERNAME_TAKEN', 'Username is already taken.');
      }
      next.username = normalized;
    }
    // Clients can NEVER change role or account status through profile updates
    return store.update('user_profiles', userId, next);
  }

  async function updateSettings(userId, patch) {
    const existing = (await store.findById('user_settings', userId)) || defaultSettings(userId);
    const merged = {
      ...existing,
      ...patch,
      userId,
      notifications: { ...existing.notifications, ...(patch.notifications || {}) },
      privacy: { ...existing.privacy, ...(patch.privacy || {}) }
    };
    return store.upsert('user_settings', userId, merged);
  }

  async function registerDevice(userId, devicePayload) {
    const id = devicePayload.deviceId || store.newId('dev');
    const device = await store.upsert('devices', id, {
      id,
      userId,
      name: devicePayload.name || 'Android Device',
      platform: devicePayload.platform || 'android',
      appVersion: devicePayload.appVersion || '1.0.0',
      runtimeVersion: devicePayload.runtimeVersion || '1.0.0',
      lastActiveAt: new Date().toISOString()
    });
    if (devicePayload.pushToken) {
      await store.upsert('push_tokens', `${userId}:${id}`, {
        id: `${userId}:${id}`,
        userId,
        deviceId: id,
        token: devicePayload.pushToken,
        platform: devicePayload.platform || 'android'
      });
    }
    return device;
  }

  async function linkDevice(userId, { label, deviceType, pairingCode }) {
    if (!pairingCode || String(pairingCode).length < 6) {
      throw new AppError(400, 'INVALID_PAIRING_CODE', 'Invalid QR pairing code.');
    }
    return store.insert('linked_devices', {
      userId,
      label: label || 'Web Session',
      deviceType: deviceType || 'web',
      pairingCodeHash: pairingCode.slice(-6),
      approved: true,
      lastSyncedAt: new Date().toISOString()
    });
  }

  async function deleteAccount(userId) {
    await store.update('users', userId, { status: ACCOUNT_STATUS.DELETED, deletedAt: new Date().toISOString() });
    await store.removeWhere('push_tokens', (t) => t.userId === userId);
    await store.removeWhere('sessions', (s) => s.userId === userId);
    await store.removeWhere('linked_devices', (d) => d.userId === userId);
    return { deleted: true };
  }

  return {
    syncAuthenticatedUser,
    getFullProfile,
    updateProfile,
    updateSettings,
    registerDevice,
    linkDevice,
    deleteAccount
  };
}
