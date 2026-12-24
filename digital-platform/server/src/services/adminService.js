import { ACCOUNT_STATUS, AI_ASSISTANT_ENTITY, APP_BRAND, WS_EVENTS } from '@digital/shared';
import { AppError } from '../middleware/errorHandler.js';

export function createConfigService({ store, emitGlobal }) {
  async function getVersionInfo() {
    const settings = await store.findById('application_settings', 'global');
    return {
      app: APP_BRAND.id,
      name: APP_BRAND.nameEn,
      nameAr: APP_BRAND.nameAr,
      appVersion: settings?.appVersion || '1.0.0',
      apiVersion: settings?.apiVersion || APP_BRAND.apiVersion,
      minSupportedAppVersion: settings?.minSupportedAppVersion || APP_BRAND.minSupportedAppVersion,
      runtimeVersion: settings?.runtimeVersion || APP_BRAND.runtimeVersion,
      serverTime: new Date().toISOString()
    };
  }

  async function getRemoteConfig() {
    const settings = await store.findById('application_settings', 'global');
    const flags = await store.findAll('feature_flags');
    const flagMap = {};
    for (const f of flags) flagMap[f.key] = Boolean(f.enabled);

    return {
      appVersion: settings?.appVersion || '1.0.0',
      apiVersion: settings?.apiVersion || APP_BRAND.apiVersion,
      minSupportedAppVersion: settings?.minSupportedAppVersion || APP_BRAND.minSupportedAppVersion,
      runtimeVersion: settings?.runtimeVersion || APP_BRAND.runtimeVersion,
      maintenanceMode: Boolean(settings?.maintenanceMode),
      announcement: settings?.announcement || null,
      featureFlags: flagMap,
      limits: settings?.limits || {},
      ai: {
        enabled: Boolean(settings?.aiEnabled !== false && flagMap.aiAssistant !== false),
        activeProvider: settings?.activeAiProvider || 'gemini',
        activeModel: settings?.activeAiModel || 'gemini-2.5-flash',
        assistantEntityId: AI_ASSISTANT_ENTITY.id,
        assistantHandle: `@${AI_ASSISTANT_ENTITY.username}`
      }
    };
  }

  async function broadcastConfigUpdate() {
    if (emitGlobal) {
      emitGlobal(WS_EVENTS.CONFIG_UPDATED, await getRemoteConfig());
    }
  }

  return { getVersionInfo, getRemoteConfig, broadcastConfigUpdate };
}

export function createAdminService({ store, configService, aiProviderRouter, onlineUsers }) {
  async function logAction(actorId, action, targetType, targetId, outcome = 'success', details = {}) {
    return store.insert('admin_logs', {
      actorId,
      action,
      targetType,
      targetId,
      outcome,
      details,
      timestamp: new Date().toISOString()
    });
  }

  async function getDashboardStats() {
    const now = Date.now();
    const dayAgo = now - 24 * 3600_000;
    const users = await store.filter('users', (u) => !u.isSystemBot);
    const dbStats = await store.getStats();
    const aiRequests = await store.findAll('ai_requests');
    const reports = await store.filter('reports', (r) => r.status === 'open');
    const settings = await store.findById('application_settings', 'global');

    return {
      usersTotal: users.length,
      usersActive: users.filter((u) => u.status === ACCOUNT_STATUS.ACTIVE).length,
      usersOnline: onlineUsers ? onlineUsers.size : 0,
      usersNew24h: users.filter((u) => new Date(u.createdAt).getTime() >= dayAgo).length,
      conversationsCount: dbStats.counts.conversations || 0,
      messagesCount: dbStats.counts.messages || 0,
      groupsCount: dbStats.counts.groups || 0,
      communitiesCount: dbStats.counts.communities || 0,
      channelsCount: dbStats.counts.channels || 0,
      callsCount: dbStats.counts.calls || 0,
      openReportsCount: reports.length,
      storageBytes: dbStats.totalBytes,
      aiRequestsTotal: aiRequests.length,
      aiRequestsFailed: aiRequests.filter((r) => r.status === 'failed').length,
      serverStatus: 'healthy',
      databaseEngine: dbStats.engine,
      maintenanceMode: Boolean(settings?.maintenanceMode),
      uptimeSeconds: Math.floor(process.uptime())
    };
  }

  // Strictly NO private message contents returned to owner!
  async function listUsers({ search = '', status = '' } = {}) {
    const users = await store.filter('users', (u) => !u.isSystemBot);
    const profiles = await store.findAll('user_profiles');
    const pMap = new Map(profiles.map((p) => [p.userId, p]));
    return users
      .map((u) => ({
        id: u.id,
        email: u.email,
        emailVerified: u.emailVerified,
        role: u.role,
        status: u.status,
        displayName: pMap.get(u.id)?.displayName || '',
        username: pMap.get(u.id)?.username || '',
        createdAt: u.createdAt,
        lastSeenAt: u.lastSeenAt,
        isOnline: onlineUsers ? onlineUsers.has(u.id) : false
      }))
      .filter((u) => {
        if (status && u.status !== status) return false;
        if (search) {
          const q = search.toLowerCase();
          return u.email.includes(q) || u.displayName.toLowerCase().includes(q) || u.username.includes(q);
        }
        return true;
      });
  }

  async function setUserStatus(actorId, userId, status, reason = '') {
    if (!Object.values(ACCOUNT_STATUS).includes(status)) {
      throw new AppError(400, 'INVALID_STATUS', 'Invalid account status.');
    }
    const target = await store.findById('users', userId);
    if (!target || target.isSystemBot) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    const updated = await store.update('users', userId, { status, moderationReason: reason });
    if (status === ACCOUNT_STATUS.BANNED || status === ACCOUNT_STATUS.SUSPENDED) {
      await store.removeWhere('sessions', (s) => s.userId === userId);
    }
    await logAction(actorId, `user.status.${status}`, 'user', userId, 'success', { reason });
    return updated;
  }

  async function listGroupsForAdmin() {
    const groups = await store.findAll('groups');
    const members = await store.findAll('conversation_members');
    return groups.map((g) => ({
      ...g,
      memberCount: members.filter((m) => m.conversationId === g.id && !m.isSystemBot).length
    }));
  }

  async function deleteGroupByAdmin(actorId, groupId, reason = '') {
    const removed = await store.remove('groups', groupId);
    if (!removed) throw new AppError(404, 'GROUP_NOT_FOUND', 'Group not found.');
    await store.remove('conversations', groupId);
    await store.removeWhere('group_invites', (i) => i.groupId === groupId);
    await logAction(actorId, 'group.delete', 'group', groupId, 'success', { reason });
    return { deleted: true };
  }

  async function updateAiSettings(actorId, patch) {
    const updated = await store.update('application_settings', 'global', {
      ...(patch.aiEnabled !== undefined ? { aiEnabled: Boolean(patch.aiEnabled) } : {}),
      ...(patch.activeAiProvider ? { activeAiProvider: patch.activeAiProvider } : {}),
      ...(patch.activeAiModel ? { activeAiModel: patch.activeAiModel } : {}),
      ...(patch.limits ? { limits: { ...(await store.findById('application_settings', 'global')).limits, ...patch.limits } } : {})
    });
    await logAction(actorId, 'ai.settings.update', 'system', 'global', 'success', patch);
    await configService.broadcastConfigUpdate();
    return { settings: updated, providers: aiProviderRouter.getProviderStatus() };
  }

  async function setFeatureFlag(actorId, key, enabled) {
    const flag = await store.upsert('feature_flags', key, { id: key, key, enabled: Boolean(enabled) });
    await logAction(actorId, 'feature_flag.update', 'feature_flag', key, 'success', { enabled });
    await configService.broadcastConfigUpdate();
    return flag;
  }

  async function setMaintenanceMode(actorId, enabled, announcement = null) {
    const settings = await store.update('application_settings', 'global', {
      maintenanceMode: Boolean(enabled),
      ...(announcement !== null ? { announcement } : {})
    });
    await logAction(actorId, 'system.maintenance', 'system', 'global', 'success', { enabled });
    await configService.broadcastConfigUpdate();
    return settings;
  }

  async function resolveReport(actorId, reportId, decision, note = '') {
    const report = await store.update('reports', reportId, {
      status: 'resolved',
      decision,
      resolutionNote: note,
      resolvedBy: actorId,
      resolvedAt: new Date().toISOString()
    });
    if (!report) throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found.');
    await logAction(actorId, 'report.resolve', 'report', reportId, 'success', { decision, note });
    return report;
  }

  async function listAuditLogs(limit = 100) {
    const logs = await store.findAll('admin_logs');
    return logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, limit);
  }

  return {
    logAction,
    getDashboardStats,
    listUsers,
    setUserStatus,
    listGroupsForAdmin,
    deleteGroupByAdmin,
    updateAiSettings,
    setFeatureFlag,
    setMaintenanceMode,
    resolveReport,
    listAuditLogs
  };
}
