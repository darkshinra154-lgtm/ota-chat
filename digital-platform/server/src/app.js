import http from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { JsonStore } from './database/jsonStore.js';
import { runMigrations } from './database/migrations.js';
import { createSupabaseVerifier } from './security/supabaseAuth.js';
import { RateLimiter } from './security/rateLimiter.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { errorHandler, requestLogger } from './middleware/errorHandler.js';
import { createAiProviderRouter } from './providers/aiProvider.js';
import { createPushProvider } from './providers/pushProvider.js';
import { createLocalStorageProvider } from './providers/storageProvider.js';
import { createAuthService } from './services/authService.js';
import { createMessagingService } from './services/messagingService.js';
import { createGroupService } from './services/groupService.js';
import { createSocialService } from './services/socialService.js';
import { createCallService } from './services/callService.js';
import { createAiService } from './services/aiService.js';
import { createAdminService, createConfigService } from './services/adminService.js';
import { createEncryptionService } from './services/encryptionService.js';
import { attachSocketServer } from './websocket/socketServer.js';
import { startWorkers } from './workers/index.js';
import { createApiRouter } from './controllers/apiRouter.js';

export async function createDigitalServer({
  env,
  supabaseVerifier: customSupabaseVerifier = null,
  aiAdapter = null,
  startBackgroundWorkers = true
}) {
  const store = new JsonStore(env.jsonDbDir, { maxBackups: env.maxBackups });
  await store.init();
  await runMigrations(store, env);

  const storageProvider = createLocalStorageProvider(env);
  await storageProvider.init();

  const supabaseVerifier = createSupabaseVerifier(env, customSupabaseVerifier);
  const rateLimiter = new RateLimiter();
  const aiProviderRouter = createAiProviderRouter(env, aiAdapter);
  const pushProvider = createPushProvider(env);

  const authService = createAuthService({ store, env });
  const app = express();
  const httpServer = http.createServer(app);

  const socketCtx = attachSocketServer(httpServer, { env, supabaseVerifier, authService, store });

  const configService = createConfigService({ store, emitGlobal: socketCtx.emitGlobal });
  const aiService = createAiService({
    store,
    aiProviderRouter,
    rateLimiter,
    emitToConversation: socketCtx.emitToConversation
  });
  const messagingService = createMessagingService({
    store,
    emitToUsers: socketCtx.emitToUsers,
    emitToConversation: socketCtx.emitToConversation,
    aiService,
    pushProvider
  });
  const groupService = createGroupService({
    store,
    emitToConversation: socketCtx.emitToConversation
  });
  const socialService = createSocialService({ store, emitGlobal: socketCtx.emitGlobal });
  const callService = createCallService({
    store,
    webrtcConfig: env.webrtc,
    emitToUsers: socketCtx.emitToUsers
  });
  const adminService = createAdminService({
    store,
    configService,
    aiProviderRouter,
    onlineUsers: socketCtx.onlineUsers
  });
  const encryptionService = createEncryptionService({ store });

  const authMiddleware = createAuthMiddleware({ store, supabaseVerifier, authService });

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.corsOrigins.includes('*') ? true : env.corsOrigins,
      credentials: true
    })
  );
  // Larger limit to support direct base64 local media uploads without S3
  app.use(express.json({ limit: '35mb' }));
  app.use(requestLogger);

  app.use(
    '/api',
    createApiRouter({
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
    })
  );

  app.use((_req, res) => {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Endpoint not found.' });
  });
  app.use(errorHandler);

  const workers = startBackgroundWorkers
    ? startWorkers({ store, messagingService, aiService })
    : { runScheduledMessagesTick: async () => 0, runExpiryTick: async () => ({}), runAiRetryTick: async () => 0, stop: () => {} };

  return {
    app,
    httpServer,
    store,
    storageProvider,
    services: {
      authService,
      messagingService,
      groupService,
      socialService,
      callService,
      aiService,
      adminService,
      configService,
      encryptionService
    },
    workers,
    socketCtx,
    close: async () => {
      workers.stop();
      socketCtx.io.close();
      await new Promise((resolve) => httpServer.close(resolve));
    }
  };
}
