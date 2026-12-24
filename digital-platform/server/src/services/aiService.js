import { AI_ASSISTANT_ENTITY, MESSAGE_STATUS, MESSAGE_TYPES, WS_EVENTS } from '@digital/shared';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Orchestrates direct AI conversations and real @AI mentions inside groups.
 * Guards against:
 * - Infinite loops (never processes AI's own messages)
 * - Duplicate replies (strict idempotency keyed by triggerMessage.id)
 * - Unauthorized / disabled AI usage
 * - Rate limit abuse
 */
export function createAiService({ store, aiProviderRouter, rateLimiter, emitToConversation }) {
  async function getConfig() {
    const settings = await store.findById('application_settings', 'global');
    const flag = await store.findById('feature_flags', 'aiAssistant');
    const groupFlag = await store.findById('feature_flags', 'aiGroupMentions');
    return {
      enabled: Boolean(settings?.aiEnabled !== false && flag?.enabled !== false),
      groupMentionsEnabled: Boolean(groupFlag?.enabled !== false),
      provider: settings?.activeAiProvider || 'gemini',
      model: settings?.activeAiModel || 'gemini-2.5-flash',
      limits: settings?.limits || {}
    };
  }

  async function enqueueConversationReply({ conversation, triggerMessage, requesterUserId }) {
    // Hard loop prevention
    if (triggerMessage.senderId === AI_ASSISTANT_ENTITY.id || triggerMessage.senderIsAi) {
      return null;
    }

    const cfg = await getConfig();
    if (!cfg.enabled) {
      throw new AppError(503, 'AI_DISABLED', 'Digital AI is temporarily disabled.');
    }
    if (conversation.type === 'group' && !cfg.groupMentionsEnabled) {
      throw new AppError(503, 'AI_GROUP_DISABLED', 'AI mentions in groups are disabled.');
    }

    if (conversation.type === 'group') {
      const perms = await store.findById('group_permissions', conversation.id);
      if (perms?.allowAiMentions === false) {
        throw new AppError(403, 'AI_NOT_ALLOWED_IN_GROUP', 'Admins have disabled @AI in this group.');
      }
    }

    // Duplicate prevention: one AI job per trigger message
    const existingJob = await store.findOne('ai_jobs', (j) => j.triggerMessageId === triggerMessage.id);
    if (existingJob) {
      return existingJob;
    }

    // Rate limiting
    const perMinLimit = Number(cfg.limits.aiRequestsPerUserPerMinute || 12);
    const check = rateLimiter.consume(`ai:${requesterUserId}`, perMinLimit, 60_000);
    if (!check.allowed) {
      if (emitToConversation) {
        emitToConversation(conversation.id, WS_EVENTS.AI_ERROR, {
          conversationId: conversation.id,
          triggerMessageId: triggerMessage.id,
          error: 'AI_RATE_LIMITED',
          retryAfterMs: check.retryAfterMs
        });
      }
      throw new AppError(429, 'AI_RATE_LIMITED', 'AI request rate limit exceeded.');
    }

    const job = await store.insert('ai_jobs', {
      conversationId: conversation.id,
      triggerMessageId: triggerMessage.id,
      requesterUserId,
      provider: cfg.provider,
      model: cfg.model,
      status: 'pending',
      attempts: 0,
      maxAttempts: 3,
      lastError: null,
      responseMessageId: null
    });

    // Process immediately in background (or synchronously in tests via processJob)
    if (process.env.NODE_ENV !== 'test') {
      setImmediate(() => {
        processJob(job.id).catch(() => {});
      });
    }
    return job;
  }

  async function processJob(jobId) {
    const job = await store.findById('ai_jobs', jobId);
    if (!job || job.status === 'completed' || job.status === 'processing') return job;

    const triggerMessage = await store.findById('messages', job.triggerMessageId);
    const conversation = await store.findById('conversations', job.conversationId);
    if (!triggerMessage || !conversation) {
      return store.update('ai_jobs', jobId, { status: 'failed', lastError: 'Trigger message or conversation missing.' });
    }

    // Double-check duplicate response message before calling external API
    const alreadyReplied = await store.findOne(
      'messages',
      (m) => m.senderId === AI_ASSISTANT_ENTITY.id && m.metadata?.triggerMessageId === triggerMessage.id
    );
    if (alreadyReplied) {
      return store.update('ai_jobs', jobId, { status: 'completed', responseMessageId: alreadyReplied.id });
    }

    await store.update('ai_jobs', jobId, { status: 'processing', attempts: (job.attempts || 0) + 1 });
    if (emitToConversation) {
      emitToConversation(conversation.id, WS_EVENTS.AI_TYPING, {
        conversationId: conversation.id,
        triggerMessageId: triggerMessage.id,
        isTyping: true
      });
    }

    try {
      // Gather minimal, authorized context (only quoted message + recent turns, never unrelated private chats)
      const contextMsgs = [];
      if (triggerMessage.replyToMessageId) {
        const quoted = await store.findById('messages', triggerMessage.replyToMessageId);
        if (quoted && quoted.conversationId === conversation.id && !quoted.deletedForEveryone) {
          contextMsgs.push({
            role: quoted.senderId === AI_ASSISTANT_ENTITY.id ? 'assistant' : 'user',
            content: `[Referenced message from ${quoted.senderName || 'member'}]: ${quoted.body}`
          });
        }
      }
      if (conversation.type === 'ai') {
        const history = (await store.filter('messages', (m) => m.conversationId === conversation.id && !m.deletedForEveryone))
          .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
          .slice(-10);
        for (const h of history) {
          if (h.id === triggerMessage.id) continue;
          contextMsgs.push({
            role: h.senderId === AI_ASSISTANT_ENTITY.id ? 'assistant' : 'user',
            content: h.body
          });
        }
      }

      const cleanedPrompt = String(triggerMessage.body || '').replace(/@(ai|meta\s*ai|digital\s*ai)/gi, '').trim();
      contextMsgs.push({
        role: 'user',
        content: cleanedPrompt || triggerMessage.body
      });

      const systemPrompt =
        'You are Digital AI (مساعد ديجيتال الذكي), a helpful, concise, privacy-respecting assistant inside the Digital messaging app. Reply in the same language the user writes (Arabic or English). Never claim to be WhatsApp internal models.';

      const result = await aiProviderRouter.generate({
        provider: job.provider,
        model: job.model,
        systemPrompt,
        messages: contextMsgs
      });

      const replyMessage = await store.insert('messages', {
        clientMessageId: `ai_reply_${triggerMessage.id}`,
        conversationId: conversation.id,
        senderId: AI_ASSISTANT_ENTITY.id,
        senderName: AI_ASSISTANT_ENTITY.displayNameAr,
        senderIsAi: true,
        type: MESSAGE_TYPES.AI_RESPONSE,
        body: result.text,
        mentions: [],
        attachments: [],
        replyToMessageId: triggerMessage.id,
        forwardedFromId: null,
        isPinned: false,
        pinnedUntil: null,
        isStarredBy: [],
        isViewOnce: false,
        viewedBy: [],
        expiresAt: null,
        reactions: {},
        status: MESSAGE_STATUS.SENT,
        editedAt: null,
        deletedForEveryone: false,
        deletedForUserIds: [],
        metadata: {
          triggerMessageId: triggerMessage.id,
          requesterUserId: job.requesterUserId,
          provider: result.provider,
          model: result.model
        }
      });

      await store.insert('ai_requests', {
        jobId,
        userId: job.requesterUserId,
        conversationId: conversation.id,
        provider: job.provider,
        model: job.model,
        status: 'success',
        usage: result.usage || null
      });

      const doneJob = await store.update('ai_jobs', jobId, {
        status: 'completed',
        responseMessageId: replyMessage.id,
        lastError: null
      });

      if (emitToConversation) {
        emitToConversation(conversation.id, WS_EVENTS.AI_TYPING, {
          conversationId: conversation.id,
          triggerMessageId: triggerMessage.id,
          isTyping: false
        });
        emitToConversation(conversation.id, WS_EVENTS.AI_RESPONSE, replyMessage);
        emitToConversation(conversation.id, WS_EVENTS.MESSAGE_NEW, replyMessage);
      }
      return doneJob;
    } catch (err) {
      await store.insert('ai_requests', {
        jobId,
        userId: job.requesterUserId,
        conversationId: conversation.id,
        provider: job.provider,
        model: job.model,
        status: 'failed',
        error: err.message
      });

      const failedAttempts = (job.attempts || 0) + 1;
      const failedJob = await store.update('ai_jobs', jobId, {
        status: failedAttempts >= (job.maxAttempts || 3) ? 'failed' : 'retry_pending',
        lastError: err.message
      });

      if (emitToConversation) {
        emitToConversation(conversation.id, WS_EVENTS.AI_TYPING, {
          conversationId: conversation.id,
          triggerMessageId: triggerMessage.id,
          isTyping: false
        });
        emitToConversation(conversation.id, WS_EVENTS.AI_ERROR, {
          conversationId: conversation.id,
          triggerMessageId: triggerMessage.id,
          error: 'AI_PROVIDER_ERROR',
          message: err.message
        });
      }
      return failedJob;
    }
  }

  async function saveMemory(userId, content) {
    return store.insert('ai_memory', { userId, content: String(content).trim().slice(0, 500) });
  }

  async function listMemory(userId) {
    return store.filter('ai_memory', (m) => m.userId === userId);
  }

  async function clearMemory(userId) {
    const removed = await store.removeWhere('ai_memory', (m) => m.userId === userId);
    return { removed };
  }

  return { getConfig, enqueueConversationReply, processJob, saveMemory, listMemory, clearMemory };
}
