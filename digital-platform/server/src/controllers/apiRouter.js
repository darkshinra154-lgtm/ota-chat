import express from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';

const profilePatchSchema = z.object({
  displayName: z.string().min(1).max(60).optional(),
  username: z.string().min(3).max(24).optional(),
  about: z.string().max(240).optional(),
  avatarUrl: z.string().url().nullable().optional()
});

const sendMessageSchema = z.object({
  clientMessageId: z.string().min(1).max(120).optional(),
  type: z.string().default('text'),
  body: z.string().max(8000).default(''),
  mentions: z
    .array(
      z.object({
        type: z.enum(['user', 'all', 'ai']),
        entityId: z.string().min(1),
        displayText: z.string().default('')
      })
    )
    .optional(),
  attachments: z.array(z.any()).optional(),
  replyToMessageId: z.string().nullable().optional(),
  forwardedFromId: z.string().nullable().optional(),
  isViewOnce: z.boolean().optional(),
  metadata: z.record(z.any()).optional()
});

export function createApiRouter({
  store,
  authMiddleware,
  authService,
  messagingService,
  groupService,
  socialService,
  callService,
  aiService,
  adminService,
  configService,
  encryptionService,
  storageProvider
}) {
  const router = express.Router();
  const { requireAuth, requireOwner, requireNotMaintenance } = authMiddleware;

  // ---------------- Public Health / Version / Remote Config ----------------
  router.get(
    '/health',
    asyncHandler(async (_req, res) => {
      const db = await store.getStats();
      res.json({
        status: 'ok',
        uptimeSeconds: Math.floor(process.uptime()),
        database: { engine: db.engine, totalBytes: db.totalBytes, collections: db.collectionCount }
      });
    })
  );

  router.get(
    '/version',
    asyncHandler(async (_req, res) => {
      res.json(await configService.getVersionInfo());
    })
  );

  router.get(
    '/config/remote',
    asyncHandler(async (_req, res) => {
      res.json(await configService.getRemoteConfig());
    })
  );

  // ---------------- Public Local Media Serving (replaces S3) ----------------
  router.get(
    '/media/:filename',
    asyncHandler(async (req, res) => {
      const filePath = storageProvider.resolveSafePath(req.params.filename);
      const record = await store.findById('media', req.params.filename);
      if (record?.mimeType) res.setHeader('Content-Type', record.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.sendFile(filePath, (err) => {
        if (err && !res.headersSent) res.status(404).json({ error: 'MEDIA_NOT_FOUND', message: 'File not found.' });
      });
    })
  );

  // ---------------- Public Guest Web Flows (no account required) ----------------
  router.get(
    '/public/events/:code',
    asyncHandler(async (req, res) => {
      res.json(await socialService.getEventByInviteCode(req.params.code));
    })
  );

  router.post(
    '/public/events/:code/rsvp',
    asyncHandler(async (req, res) => {
      const info = await socialService.getEventByInviteCode(req.params.code);
      const parsed = z
        .object({ guestName: z.string().min(1).max(60), response: z.enum(['going', 'maybe', 'not_going']) })
        .parse(req.body);
      const saved = await socialService.respondToEvent(info.event.id, parsed);
      res.json(saved);
    })
  );

  router.post(
    '/public/calls/:code/join',
    asyncHandler(async (req, res) => {
      const parsed = z.object({ guestName: z.string().min(1).max(48) }).parse(req.body);
      res.json(await callService.requestGuestJoin(req.params.code, parsed.guestName));
    })
  );

  // ---------------- Authenticated v1 API ----------------
  const v1 = express.Router();
  v1.use(requireAuth, requireNotMaintenance);

  // Auth / Profile / Settings / Devices
  v1.get(
    '/me',
    asyncHandler(async (req, res) => {
      res.json(await authService.getFullProfile(req.user.id));
    })
  );

  v1.patch(
    '/me/profile',
    asyncHandler(async (req, res) => {
      const patch = profilePatchSchema.parse(req.body);
      res.json(await authService.updateProfile(req.user.id, patch));
    })
  );

  v1.patch(
    '/me/settings',
    asyncHandler(async (req, res) => {
      res.json(await authService.updateSettings(req.user.id, req.body || {}));
    })
  );

  v1.delete(
    '/me',
    asyncHandler(async (req, res) => {
      res.json(await authService.deleteAccount(req.user.id));
    })
  );

  v1.post(
    '/devices/register',
    asyncHandler(async (req, res) => {
      res.json(await authService.registerDevice(req.user.id, req.body || {}));
    })
  );

  v1.get(
    '/devices/linked',
    asyncHandler(async (req, res) => {
      res.json(await store.filter('linked_devices', (d) => d.userId === req.user.id));
    })
  );

  v1.post(
    '/devices/link',
    asyncHandler(async (req, res) => {
      res.json(await authService.linkDevice(req.user.id, req.body || {}));
    })
  );

  v1.delete(
    '/devices/linked/:id',
    asyncHandler(async (req, res) => {
      const item = await store.findById('linked_devices', req.params.id);
      if (!item || item.userId !== req.user.id) throw new AppError(404, 'DEVICE_NOT_FOUND', 'Linked device not found.');
      await store.remove('linked_devices', item.id);
      res.json({ unlinked: true });
    })
  );

  // User discovery & blocking
  v1.get(
    '/users/search',
    asyncHandler(async (req, res) => {
      const q = String(req.query.q || '').trim().toLowerCase();
      const profiles = await store.findAll('user_profiles');
      const matches = profiles
        .filter((p) => !p.isSystemBot && p.userId !== req.user.id)
        .filter(
          (p) =>
            !q ||
            (p.displayName || '').toLowerCase().includes(q) ||
            (p.username || '').toLowerCase().includes(q)
        )
        .slice(0, 30);
      res.json(matches);
    })
  );

  v1.post(
    '/users/:targetId/block',
    asyncHandler(async (req, res) => {
      const id = `${req.user.id}:${req.params.targetId}`;
      res.json(await store.upsert('blocked_users', id, { id, userId: req.user.id, blockedUserId: req.params.targetId }));
    })
  );

  v1.delete(
    '/users/:targetId/block',
    asyncHandler(async (req, res) => {
      await store.remove('blocked_users', `${req.user.id}:${req.params.targetId}`);
      res.json({ blocked: false });
    })
  );

  // E2EE public key bundles
  v1.post(
    '/keys/publish',
    asyncHandler(async (req, res) => {
      res.json(await encryptionService.publishDeviceBundle(req.user.id, req.body || {}));
    })
  );

  v1.get(
    '/keys/:userId',
    asyncHandler(async (req, res) => {
      res.json(await encryptionService.fetchUserKeyBundles(req.params.userId));
    })
  );

  // Local media upload stored on server disk (replaces S3!)
  v1.post(
    '/media/upload',
    asyncHandler(async (req, res) => {
      const parsed = z
        .object({
          fileName: z.string().min(1).max(120),
          mimeType: z.string().min(3),
          base64Data: z.string().min(1)
        })
        .parse(req.body);
      const settings = await store.findById('application_settings', 'global');
      const saved = await storageProvider.saveBase64({
        userId: req.user.id,
        fileName: parsed.fileName,
        mimeType: parsed.mimeType,
        base64Data: parsed.base64Data,
        maxBytes: settings?.limits?.maxUploadBytes
      });
      await store.insert('media', saved);
      res.status(201).json(saved);
    })
  );

  v1.delete(
    '/media/:filename',
    asyncHandler(async (req, res) => {
      const record = await store.findById('media', req.params.filename);
      if (!record || record.ownerId !== req.user.id) {
        throw new AppError(404, 'MEDIA_NOT_FOUND', 'Media not found or not owned by user.');
      }
      await storageProvider.remove(req.params.filename);
      await store.remove('media', req.params.filename);
      res.json({ deleted: true });
    })
  );

  // Conversations & Messages
  v1.get(
    '/conversations',
    asyncHandler(async (req, res) => {
      res.json(await messagingService.listConversations(req.user.id, { filter: String(req.query.filter || 'all') }));
    })
  );

  v1.post(
    '/conversations/direct',
    asyncHandler(async (req, res) => {
      const { targetUserId } = z.object({ targetUserId: z.string().min(1) }).parse(req.body);
      res.status(201).json(await messagingService.getOrCreateDirectConversation(req.user.id, targetUserId));
    })
  );

  v1.post(
    '/conversations/ai',
    asyncHandler(async (req, res) => {
      res.status(201).json(await messagingService.getOrCreateAiConversation(req.user.id));
    })
  );

  v1.get(
    '/conversations/:id/messages',
    asyncHandler(async (req, res) => {
      res.json(
        await messagingService.listMessages(req.params.id, req.user.id, {
          limit: req.query.limit,
          before: req.query.before,
          search: String(req.query.search || ''),
          filter: String(req.query.filter || '')
        })
      );
    })
  );

  v1.post(
    '/conversations/:id/messages',
    asyncHandler(async (req, res) => {
      const parsed = sendMessageSchema.parse(req.body);
      res.status(201).json(await messagingService.sendMessage(req.params.id, req.user.id, parsed));
    })
  );

  v1.patch(
    '/conversations/:id/prefs',
    asyncHandler(async (req, res) => {
      res.json(await messagingService.updateMemberChatPrefs(req.params.id, req.user.id, req.body || {}));
    })
  );

  v1.post(
    '/conversations/:id/read',
    asyncHandler(async (req, res) => {
      res.json(await messagingService.markRead(req.params.id, req.user.id));
    })
  );

  v1.post(
    '/conversations/:id/delivered',
    asyncHandler(async (req, res) => {
      const { messageIds } = z.object({ messageIds: z.array(z.string()) }).parse(req.body);
      res.json(await messagingService.markDelivered(req.params.id, req.user.id, messageIds));
    })
  );

  v1.post(
    '/conversations/:id/clear',
    asyncHandler(async (req, res) => {
      res.json(await messagingService.clearChatForUser(req.params.id, req.user.id));
    })
  );

  v1.post(
    '/conversations/:id/schedule',
    asyncHandler(async (req, res) => {
      res.status(201).json(await messagingService.scheduleMessage(req.params.id, req.user.id, req.body || {}));
    })
  );

  v1.get(
    '/scheduled',
    asyncHandler(async (req, res) => {
      res.json(await store.filter('scheduled_messages', (s) => s.senderId === req.user.id && s.status === 'pending'));
    })
  );

  v1.delete(
    '/scheduled/:id',
    asyncHandler(async (req, res) => {
      const item = await store.findById('scheduled_messages', req.params.id);
      if (!item || item.senderId !== req.user.id) throw new AppError(404, 'NOT_FOUND', 'Scheduled message not found.');
      await store.remove('scheduled_messages', item.id);
      res.json({ deleted: true });
    })
  );

  v1.patch(
    '/messages/:messageId',
    asyncHandler(async (req, res) => {
      const { body } = z.object({ body: z.string().min(1).max(8000) }).parse(req.body);
      res.json(await messagingService.editMessage(req.params.messageId, req.user.id, body));
    })
  );

  v1.delete(
    '/messages/:messageId',
    asyncHandler(async (req, res) => {
      const forEveryone = req.query.forEveryone === 'true';
      res.json(await messagingService.deleteMessage(req.params.messageId, req.user.id, { forEveryone }));
    })
  );

  v1.post(
    '/messages/:messageId/reaction',
    asyncHandler(async (req, res) => {
      const { emoji } = z.object({ emoji: z.string().min(1).max(16) }).parse(req.body);
      res.json(await messagingService.toggleReaction(req.params.messageId, req.user.id, emoji));
    })
  );

  v1.post(
    '/messages/:messageId/pin',
    asyncHandler(async (req, res) => {
      res.json(await messagingService.pinMessage(req.params.messageId, req.user.id, req.body || {}));
    })
  );

  v1.post(
    '/messages/:messageId/star',
    asyncHandler(async (req, res) => {
      res.json(await messagingService.toggleStar(req.params.messageId, req.user.id));
    })
  );

  // Groups
  v1.post(
    '/groups',
    asyncHandler(async (req, res) => {
      res.status(201).json(await groupService.createGroup(req.user.id, req.body || {}));
    })
  );

  v1.get(
    '/groups/:groupId',
    asyncHandler(async (req, res) => {
      res.json(await groupService.getGroupWithDetails(req.params.groupId, req.user.id));
    })
  );

  v1.patch(
    '/groups/:groupId',
    asyncHandler(async (req, res) => {
      res.json(await groupService.updateGroup(req.params.groupId, req.user.id, req.body || {}));
    })
  );

  v1.patch(
    '/groups/:groupId/permissions',
    asyncHandler(async (req, res) => {
      res.json(await groupService.updatePermissions(req.params.groupId, req.user.id, req.body || {}));
    })
  );

  v1.post(
    '/groups/:groupId/members',
    asyncHandler(async (req, res) => {
      const { userId } = z.object({ userId: z.string().min(1) }).parse(req.body);
      res.status(201).json(await groupService.addMember(req.params.groupId, req.user.id, userId));
    })
  );

  v1.delete(
    '/groups/:groupId/members/:userId',
    asyncHandler(async (req, res) => {
      res.json(await groupService.removeMember(req.params.groupId, req.user.id, req.params.userId));
    })
  );

  v1.patch(
    '/groups/:groupId/members/:userId/role',
    asyncHandler(async (req, res) => {
      const { role } = z.object({ role: z.enum(['admin', 'member']) }).parse(req.body);
      res.json(await groupService.setMemberRole(req.params.groupId, req.user.id, req.params.userId, role));
    })
  );

  v1.post(
    '/groups/:groupId/invites',
    asyncHandler(async (req, res) => {
      res.status(201).json(await groupService.createInviteLink(req.params.groupId, req.user.id));
    })
  );

  v1.post(
    '/groups/join/:code',
    asyncHandler(async (req, res) => {
      res.json(await groupService.joinViaInvite(req.params.code, req.user.id));
    })
  );

  v1.post(
    '/groups/:groupId/requests/:requestId',
    asyncHandler(async (req, res) => {
      const { approve } = z.object({ approve: z.boolean() }).parse(req.body);
      res.json(await groupService.resolveJoinRequest(req.params.groupId, req.user.id, req.params.requestId, approve));
    })
  );

  v1.post(
    '/groups/:groupId/members/:userId/tag',
    asyncHandler(async (req, res) => {
      const { tag } = z.object({ tag: z.string().max(32) }).parse(req.body);
      res.json(await groupService.setMemberTag(req.params.groupId, req.user.id, req.params.userId, tag));
    })
  );

  // Communities
  v1.get(
    '/communities',
    asyncHandler(async (req, res) => {
      res.json(await socialService.listCommunities(req.user.id));
    })
  );

  v1.post(
    '/communities',
    asyncHandler(async (req, res) => {
      res.status(201).json(await socialService.createCommunity(req.user.id, req.body || {}));
    })
  );

  v1.post(
    '/communities/:id/groups',
    asyncHandler(async (req, res) => {
      const { groupId } = z.object({ groupId: z.string().min(1) }).parse(req.body);
      res.json(await socialService.linkGroupToCommunity(req.params.id, req.user.id, groupId));
    })
  );

  v1.patch(
    '/communities/:id/announcement',
    asyncHandler(async (req, res) => {
      const { text } = z.object({ text: z.string() }).parse(req.body);
      res.json(await socialService.updateCommunityAnnouncement(req.params.id, req.user.id, text));
    })
  );

  // Channels
  v1.get(
    '/channels',
    asyncHandler(async (req, res) => {
      res.json(await socialService.listChannels(req.user.id, { search: String(req.query.search || '') }));
    })
  );

  v1.post(
    '/channels',
    asyncHandler(async (req, res) => {
      res.status(201).json(await socialService.createChannel(req.user.id, req.body || {}));
    })
  );

  v1.post(
    '/channels/:id/follow',
    asyncHandler(async (req, res) => {
      res.json(await socialService.toggleFollowChannel(req.params.id, req.user.id));
    })
  );

  v1.get(
    '/channels/:id/posts',
    asyncHandler(async (req, res) => {
      res.json(await socialService.listChannelPosts(req.params.id));
    })
  );

  v1.post(
    '/channels/:id/posts',
    asyncHandler(async (req, res) => {
      res.status(201).json(await socialService.createChannelPost(req.params.id, req.user.id, req.body || {}));
    })
  );

  // Statuses
  v1.get(
    '/statuses',
    asyncHandler(async (_req, res) => {
      res.json(await socialService.listActiveStatuses());
    })
  );

  v1.post(
    '/statuses',
    asyncHandler(async (req, res) => {
      res.status(201).json(await socialService.createStatus(req.user.id, req.body || {}));
    })
  );

  v1.post(
    '/statuses/:id/view',
    asyncHandler(async (req, res) => {
      res.json(await socialService.viewStatus(req.params.id, req.user.id));
    })
  );

  // Polls & Events
  v1.post(
    '/polls',
    asyncHandler(async (req, res) => {
      res.status(201).json(await socialService.createPoll(req.user.id, req.body || {}));
    })
  );

  v1.post(
    '/polls/:id/vote',
    asyncHandler(async (req, res) => {
      const { optionIds } = z.object({ optionIds: z.array(z.string()) }).parse(req.body);
      res.json(await socialService.votePoll(req.params.id, req.user.id, optionIds));
    })
  );

  v1.get(
    '/polls/:id',
    asyncHandler(async (req, res) => {
      res.json(await socialService.getPollResults(req.params.id, req.user.id));
    })
  );

  v1.post(
    '/events',
    asyncHandler(async (req, res) => {
      res.status(201).json(await socialService.createEvent(req.user.id, req.body || {}));
    })
  );

  v1.post(
    '/events/:id/rsvp',
    asyncHandler(async (req, res) => {
      const { response } = z.object({ response: z.enum(['going', 'maybe', 'not_going']) }).parse(req.body);
      res.json(await socialService.respondToEvent(req.params.id, { userId: req.user.id, response }));
    })
  );

  // Calls & Call Links
  v1.get(
    '/calls',
    asyncHandler(async (req, res) => {
      res.json(await callService.listCalls(req.user.id));
    })
  );

  v1.post(
    '/calls',
    asyncHandler(async (req, res) => {
      res.status(201).json(await callService.startCall(req.user.id, req.body || {}));
    })
  );

  v1.get(
    '/calls/ice-servers',
    asyncHandler(async (_req, res) => {
      res.json({ iceServers: callService.getIceServers(), mode: 'webrtc-p2p' });
    })
  );

  v1.post(
    '/calls/:id/accept',
    asyncHandler(async (req, res) => {
      res.json(await callService.acceptCall(req.params.id, req.user.id));
    })
  );

  v1.post(
    '/calls/:id/reject',
    asyncHandler(async (req, res) => {
      res.json(await callService.rejectCall(req.params.id, req.user.id));
    })
  );

  v1.post(
    '/calls/:id/end',
    asyncHandler(async (req, res) => {
      res.json(await callService.endCall(req.params.id, req.user.id));
    })
  );

  v1.post(
    '/calls/links',
    asyncHandler(async (req, res) => {
      res.status(201).json(await callService.createCallLink(req.user.id, req.body || {}));
    })
  );

  v1.post(
    '/calls/links/:code/guests/:guestId',
    asyncHandler(async (req, res) => {
      const { approve } = z.object({ approve: z.boolean() }).parse(req.body);
      res.json(await callService.resolveGuestJoin(req.params.code, req.user.id, req.params.guestId, approve));
    })
  );

  // AI Memory
  v1.get(
    '/ai/memory',
    asyncHandler(async (req, res) => {
      res.json(await aiService.listMemory(req.user.id));
    })
  );

  v1.post(
    '/ai/memory',
    asyncHandler(async (req, res) => {
      const { content } = z.object({ content: z.string().min(1).max(500) }).parse(req.body);
      res.status(201).json(await aiService.saveMemory(req.user.id, content));
    })
  );

  v1.delete(
    '/ai/memory',
    asyncHandler(async (req, res) => {
      res.json(await aiService.clearMemory(req.user.id));
    })
  );

  // Reports (user submission)
  v1.post(
    '/reports',
    asyncHandler(async (req, res) => {
      const parsed = z
        .object({
          targetType: z.enum(['user', 'group', 'channel', 'community', 'problem']),
          targetId: z.string().min(1),
          reason: z.string().min(3).max(500)
        })
        .parse(req.body);
      const report = await store.insert('reports', {
        reporterId: req.user.id,
        ...parsed,
        status: 'open'
      });
      res.status(201).json(report);
    })
  );

  // ---------------- Owner Admin API (strict server-enforced OWNER role) ----------------
  const admin = express.Router();
  admin.use(requireOwner);

  admin.get(
    '/dashboard',
    asyncHandler(async (_req, res) => {
      res.json(await adminService.getDashboardStats());
    })
  );

  admin.get(
    '/users',
    asyncHandler(async (req, res) => {
      res.json(await adminService.listUsers({ search: String(req.query.search || ''), status: String(req.query.status || '') }));
    })
  );

  admin.patch(
    '/users/:userId/status',
    asyncHandler(async (req, res) => {
      const { status, reason } = z.object({ status: z.string(), reason: z.string().optional() }).parse(req.body);
      res.json(await adminService.setUserStatus(req.user.id, req.params.userId, status, reason || ''));
    })
  );

  admin.get(
    '/groups',
    asyncHandler(async (_req, res) => {
      res.json(await adminService.listGroupsForAdmin());
    })
  );

  admin.delete(
    '/groups/:groupId',
    asyncHandler(async (req, res) => {
      res.json(await adminService.deleteGroupByAdmin(req.user.id, req.params.groupId, String(req.body?.reason || '')));
    })
  );

  admin.get(
    '/channels',
    asyncHandler(async (_req, res) => {
      res.json(await store.findAll('channels'));
    })
  );

  admin.patch(
    '/channels/:channelId/verify',
    asyncHandler(async (req, res) => {
      const { isVerified } = z.object({ isVerified: z.boolean() }).parse(req.body);
      const updated = await store.update('channels', req.params.channelId, { isVerified });
      await adminService.logAction(req.user.id, 'channel.verify', 'channel', req.params.channelId, 'success', { isVerified });
      res.json(updated);
    })
  );

  admin.get(
    '/communities',
    asyncHandler(async (_req, res) => {
      res.json(await store.findAll('communities'));
    })
  );

  admin.get(
    '/reports',
    asyncHandler(async (_req, res) => {
      res.json(await store.findAll('reports'));
    })
  );

  admin.post(
    '/reports/:reportId/resolve',
    asyncHandler(async (req, res) => {
      const { decision, note } = z.object({ decision: z.string(), note: z.string().optional() }).parse(req.body);
      res.json(await adminService.resolveReport(req.user.id, req.params.reportId, decision, note || ''));
    })
  );

  admin.get(
    '/ai',
    asyncHandler(async (_req, res) => {
      res.json({
        config: await aiService.getConfig(),
        providers: await store.findAll('ai_providers'),
        recentJobs: (await store.findAll('ai_jobs')).slice(-50).reverse(),
        requestsTotal: await store.count('ai_requests')
      });
    })
  );

  admin.patch(
    '/ai',
    asyncHandler(async (req, res) => {
      res.json(await adminService.updateAiSettings(req.user.id, req.body || {}));
    })
  );

  admin.get(
    '/feature-flags',
    asyncHandler(async (_req, res) => {
      res.json(await store.findAll('feature_flags'));
    })
  );

  admin.patch(
    '/feature-flags/:key',
    asyncHandler(async (req, res) => {
      const { enabled } = z.object({ enabled: z.boolean() }).parse(req.body);
      res.json(await adminService.setFeatureFlag(req.user.id, req.params.key, enabled));
    })
  );

  admin.post(
    '/system/maintenance',
    asyncHandler(async (req, res) => {
      const { enabled, announcement } = z
        .object({ enabled: z.boolean(), announcement: z.any().nullable().optional() })
        .parse(req.body);
      res.json(await adminService.setMaintenanceMode(req.user.id, enabled, announcement ?? null));
    })
  );

  admin.post(
    '/system/backup',
    asyncHandler(async (req, res) => {
      const file = await store.createBackup('owner-manual');
      await adminService.logAction(req.user.id, 'system.backup', 'database', 'json_store', 'success', { file });
      res.json({ created: true, file });
    })
  );

  admin.get(
    '/audit-logs',
    asyncHandler(async (_req, res) => {
      res.json(await adminService.listAuditLogs(200));
    })
  );

  v1.use('/admin', admin);
  router.use('/v1', v1);

  return router;
}
