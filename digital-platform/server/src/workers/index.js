/**
 * Background workers running safely inside the Node.js server:
 * - Scheduled Messages dispatcher (delivers even when app is closed)
 * - Expiry cleaner (statuses, disappearing messages, expired call links)
 * - AI job retry processor
 */
export function startWorkers({ store, messagingService, aiService, intervalMs = 15_000 }) {
  async function runScheduledMessagesTick() {
    const now = Date.now();
    const due = await store.filter(
      'scheduled_messages',
      (s) => s.status === 'pending' && new Date(s.sendAt).getTime() <= now
    );
    for (const item of due) {
      await store.update('scheduled_messages', item.id, { status: 'processing' });
      try {
        const sent = await messagingService.sendMessage(item.conversationId, item.senderId, {
          clientMessageId: `sched_${item.id}`,
          type: item.type || 'text',
          body: item.body,
          attachments: item.attachments || []
        });
        await store.update('scheduled_messages', item.id, {
          status: 'sent',
          sentMessageId: sent.message.id,
          sentAt: new Date().toISOString()
        });
      } catch (err) {
        await store.update('scheduled_messages', item.id, {
          status: 'failed',
          lastError: err.message
        });
      }
    }
    return due.length;
  }

  async function runExpiryTick() {
    const now = Date.now();
    const expiredStatuses = await store.removeWhere('statuses', (s) => new Date(s.expiresAt).getTime() <= now);
    const expiredMessages = await store.removeWhere(
      'messages',
      (m) => Boolean(m.expiresAt) && new Date(m.expiresAt).getTime() <= now
    );
    const expiredLinks = await store.filter('call_links', (l) => l.active && new Date(l.expiresAt).getTime() <= now);
    for (const link of expiredLinks) {
      await store.update('call_links', link.id, { active: false });
    }
    return { expiredStatuses, expiredMessages, expiredLinks: expiredLinks.length };
  }

  async function runAiRetryTick() {
    const retryable = await store.filter('ai_jobs', (j) => j.status === 'retry_pending');
    for (const job of retryable) {
      await aiService.processJob(job.id).catch(() => {});
    }
    return retryable.length;
  }

  const timer = setInterval(() => {
    Promise.allSettled([runScheduledMessagesTick(), runExpiryTick(), runAiRetryTick()]);
  }, intervalMs);
  timer.unref?.();

  return {
    runScheduledMessagesTick,
    runExpiryTick,
    runAiRetryTick,
    stop: () => clearInterval(timer)
  };
}
