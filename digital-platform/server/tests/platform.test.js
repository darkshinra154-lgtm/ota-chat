import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { JsonStore } from '../src/database/jsonStore.js';
import { runMigrations } from '../src/database/migrations.js';
import { loadEnv } from '../src/config/env.js';
import { createAuthService } from '../src/services/authService.js';
import { createMessagingService } from '../src/services/messagingService.js';
import { createGroupService } from '../src/services/groupService.js';
import { createAiService } from '../src/services/aiService.js';
import { createAiProviderRouter } from '../src/providers/aiProvider.js';
import { RateLimiter } from '../src/security/rateLimiter.js';
import { createSupabaseVerifier } from '../src/security/supabaseAuth.js';
import { createLocalStorageProvider } from '../src/providers/storageProvider.js';
import { createAdminService, createConfigService } from '../src/services/adminService.js';
import { createSocialService } from '../src/services/socialService.js';
import { startWorkers } from '../src/workers/index.js';
import { AI_ASSISTANT_ENTITY, MESSAGE_STATUS, USER_ROLES } from '../../shared/src/constants.js';

async function setupEnv() {
  process.env.NODE_ENV = 'test';
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'digital-e2e-'));
  const uploadsDir = path.join(tmpDir, 'uploads');
  const env = loadEnv({ JSON_DB_DIR: tmpDir, UPLOADS_DIR: uploadsDir, OWNER_EMAILS: 'owner@digital.test' });
  const store = new JsonStore(tmpDir);
  await store.init();
  await runMigrations(store, env);

  const events = [];
  const emitToConversation = (cid, ev, payload) => events.push({ scope: 'conv', cid, ev, payload });
  const emitToUsers = (uids, ev, payload) => events.push({ scope: 'users', uids, ev, payload });
  const emitGlobal = (ev, payload) => events.push({ scope: 'global', ev, payload });

  const aiCalls = [];
  const aiProviderRouter = createAiProviderRouter(env, async ({ messages, provider, model }) => {
    aiCalls.push({ messages, provider, model });
    return { text: `AI reply (${aiCalls.length}): ${messages[messages.length - 1].content}`, provider, model, usage: { total: 42 } };
  });

  const rateLimiter = new RateLimiter();
  const authService = createAuthService({ store, env });
  const configService = createConfigService({ store, emitGlobal });
  const aiService = createAiService({ store, aiProviderRouter, rateLimiter, emitToConversation });
  const messagingService = createMessagingService({ store, emitToUsers, emitToConversation, aiService, pushProvider: null });
  const groupService = createGroupService({ store, emitToConversation });
  const socialService = createSocialService({ store, emitGlobal });
  const adminService = createAdminService({ store, configService, aiProviderRouter, onlineUsers: new Set() });

  const cleanup = () => fs.rm(tmpDir, { recursive: true, force: true });
  return { env, store, events, aiCalls, authService, messagingService, groupService, aiService, socialService, adminService, configService, cleanup };
}

test('Supabase verifier strictly rejects phone/SMS authentication and accepts email users', async () => {
  const phoneVerifier = createSupabaseVerifier({ supabase: {} }, async () => ({
    id: 'p1',
    phone: '+201000000000',
    app_metadata: { provider: 'phone', providers: ['phone'] }
  }));
  await assert.rejects(() => phoneVerifier.verifyAccessToken('tok'), /prohibited/i);

  const okVerifier = createSupabaseVerifier({ supabase: {} }, async () => ({
    id: 'u1',
    email: 'User@Example.com',
    email_confirmed_at: new Date().toISOString(),
    user_metadata: { full_name: 'Digital User' },
    app_metadata: { provider: 'email', providers: ['email'] }
  }));
  const normalized = await okVerifier.verifyAccessToken('tok');
  assert.equal(normalized.uid, 'u1');
  assert.equal(normalized.email, 'user@example.com');
  assert.equal(normalized.emailVerified, true);
});

test('Local disk storage saves media atomically and blocks path traversal', async () => {
  const ctx = await setupEnv();
  try {
    const storage = createLocalStorageProvider(ctx.env);
    await storage.init();
    const saved = await storage.saveBase64({
      userId: 'u_1',
      fileName: 'hello.txt',
      mimeType: 'text/plain',
      base64Data: Buffer.from('digital local storage').toString('base64')
    });
    assert.ok(saved.url.includes(`/api/media/${saved.storedName}`));
    const diskPath = storage.resolveSafePath(saved.storedName);
    const content = await fs.readFile(diskPath, 'utf8');
    assert.equal(content, 'digital local storage');

    assert.throws(() => storage.resolveSafePath('../secrets.json'), /Invalid media file name/i);
    assert.throws(() => storage.resolveSafePath('.hidden'), /Invalid media file name/i);
    assert.ok((await storage.getDiskUsageBytes()) > 0);
  } finally {
    await ctx.cleanup();
  }
});

test('Direct messaging idempotency, edit, reaction, read receipt, and scheduled worker', async () => {
  const ctx = await setupEnv();
  try {
    const a = await ctx.authService.syncAuthenticatedUser({ uid: 'uid_a', email: 'a@test.com', email_verified: true, name: 'Alice' });
    const b = await ctx.authService.syncAuthenticatedUser({ uid: 'uid_b', email: 'b@test.com', email_verified: true, name: 'Bob' });

    const conv = await ctx.messagingService.getOrCreateDirectConversation(a.id, b.id);
    const first = await ctx.messagingService.sendMessage(conv.id, a.id, { clientMessageId: 'dedup_1', body: 'مرحباً بوب' });
    const dup = await ctx.messagingService.sendMessage(conv.id, a.id, { clientMessageId: 'dedup_1', body: 'مرحباً بوب' });
    assert.equal(dup.duplicate, true);
    assert.equal(dup.message.id, first.message.id);

    const edited = await ctx.messagingService.editMessage(first.message.id, a.id, 'مرحباً بوب المعدلة');
    assert.ok(edited.editedAt);

    const reacted = await ctx.messagingService.toggleReaction(first.message.id, b.id, '❤️');
    assert.deepEqual(reacted.reactions['❤️'], [b.id]);

    await ctx.messagingService.markRead(conv.id, b.id);
    const readMsg = await ctx.store.findById('messages', first.message.id);
    assert.equal(readMsg.status, MESSAGE_STATUS.READ);

    // Scheduled message delivered by worker even with app closed
    const pastTime = new Date(Date.now() - 5000).toISOString();
    await ctx.store.insert('scheduled_messages', {
      conversationId: conv.id,
      senderId: a.id,
      type: 'text',
      body: 'رسالة مجدولة',
      attachments: [],
      sendAt: pastTime,
      status: 'pending'
    });
    const workers = startWorkers({ store: ctx.store, messagingService: ctx.messagingService, aiService: ctx.aiService, intervalMs: 60_000 });
    const sentCount = await workers.runScheduledMessagesTick();
    workers.stop();
    assert.equal(sentCount, 1);
    const allMsgs = await ctx.store.filter('messages', (m) => m.conversationId === conv.id);
    assert.equal(allMsgs.length, 2);
  } finally {
    await ctx.cleanup();
  }
});

test('Group permissions and @AI mention routing (A mentions, B mentions, quoted reply, normal msg ignored, no duplicates)', async () => {
  const ctx = await setupEnv();
  try {
    const a = await ctx.authService.syncAuthenticatedUser({ uid: 'ga', email: 'ga@test.com', email_verified: true, name: 'أحمد' });
    const b = await ctx.authService.syncAuthenticatedUser({ uid: 'gb', email: 'gb@test.com', email_verified: true, name: 'سارة' });

    const { group } = await ctx.groupService.createGroup(a.id, { name: 'مجموعة ديجيتال', memberIds: [b.id] });

    // Normal message must NOT trigger AI
    const normal = await ctx.messagingService.sendMessage(group.id, a.id, { body: 'صباح الخير جميعاً' });
    assert.equal(normal.aiJob, null);
    assert.equal(ctx.aiCalls.length, 0);

    // Account A explicitly mentions @AI entity
    const mentionA = await ctx.messagingService.sendMessage(group.id, a.id, {
      body: '@AI ما هي عاصمة مصر؟',
      mentions: [{ type: 'ai', entityId: AI_ASSISTANT_ENTITY.id, displayText: '@AI' }]
    });
    assert.ok(mentionA.aiJob);
    await ctx.aiService.processJob(mentionA.aiJob.id);
    // Re-running processJob must NOT create duplicate reply
    await ctx.aiService.processJob(mentionA.aiJob.id);
    assert.equal(ctx.aiCalls.length, 1);

    // Account B mentions @AI replying to AI's previous message
    const aiReplyMsg = await ctx.store.findOne('messages', (m) => m.senderId === AI_ASSISTANT_ENTITY.id);
    assert.ok(aiReplyMsg);
    const mentionB = await ctx.messagingService.sendMessage(group.id, b.id, {
      body: '@AI اشرح باختصار أكثر',
      replyToMessageId: aiReplyMsg.id,
      mentions: [{ type: 'ai', entityId: AI_ASSISTANT_ENTITY.id, displayText: '@AI' }]
    });
    await ctx.aiService.processJob(mentionB.aiJob.id);
    assert.equal(ctx.aiCalls.length, 2);
    assert.match(ctx.aiCalls[1].messages[0].content, /Referenced message/);

    // Enforce admin-only send messages permission on Backend
    await ctx.groupService.updatePermissions(group.id, a.id, { onlyAdminsSendMessages: true });
    await assert.rejects(
      () => ctx.messagingService.sendMessage(group.id, b.id, { body: 'محاولة غير مصرح بها' }),
      /Only group admins/i
    );
  } finally {
    await ctx.cleanup();
  }
});

test('Owner role enforcement, channel subscriber privacy, polls, and event guest RSVP', async () => {
  const ctx = await setupEnv();
  try {
    const owner = await ctx.authService.syncAuthenticatedUser({ uid: 'own', email: 'owner@digital.test', email_verified: true, name: 'المالك' });
    const regular = await ctx.authService.syncAuthenticatedUser({ uid: 'reg', email: 'user@test.com', email_verified: true, name: 'مستخدم' });
    assert.equal(owner.role, USER_ROLES.OWNER);
    assert.equal(regular.role, USER_ROLES.USER);

    // Channel list hides subscriber identities from regular users
    const ch = await ctx.socialService.createChannel(owner.id, { name: 'أخبار ديجيتال', handle: 'digital_news' });
    await ctx.socialService.toggleFollowChannel(ch.id, regular.id);
    const listed = await ctx.socialService.listChannels(regular.id);
    assert.equal(listed[0].followerCount, 2);
    assert.equal(listed[0].followers, undefined);

    // Poll creation & voting
    const poll = await ctx.socialService.createPoll(owner.id, {
      conversationId: 'conv_poll',
      question: 'الوقت الأنسب؟',
      options: ['صباحاً', 'مساءً'],
      anonymous: true
    });
    const res = await ctx.socialService.votePoll(poll.id, regular.id, [poll.options[1].id]);
    assert.equal(res.totalVotes, 1);
    assert.deepEqual(res.options[1].voterIds, []);

    // Event guest RSVP without account
    const ev = await ctx.socialService.createEvent(owner.id, { title: 'لقاء ديجيتال', startsAt: new Date(Date.now() + 86400_000).toISOString() });
    await ctx.socialService.respondToEvent(ev.id, { guestName: 'ضيف ويب', response: 'going' });
    const pub = await ctx.socialService.getEventByInviteCode(ev.inviteCode);
    assert.equal(pub.summary.going, 1);

    // Remote Config update & audit log
    await ctx.adminService.setFeatureFlag(owner.id, 'aiImageGeneration', true);
    const rc = await ctx.configService.getRemoteConfig();
    assert.equal(rc.featureFlags.aiImageGeneration, true);
    const logs = await ctx.adminService.listAuditLogs();
    assert.equal(logs.length, 1);
  } finally {
    await ctx.cleanup();
  }
});
