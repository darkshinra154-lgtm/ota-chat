import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AI_PROVIDERS } from '@digital/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '../..');

export function loadEnv(overrides = {}) {
  const raw = { ...process.env, ...overrides };
  const ownerEmails = String(raw.OWNER_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const corsOrigins = String(raw.CORS_ORIGINS || 'http://localhost:5173,http://localhost:8081')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const dbDir = raw.JSON_DB_DIR
    ? path.resolve(serverRoot, raw.JSON_DB_DIR)
    : path.resolve(serverRoot, 'data');

  return {
    nodeEnv: raw.NODE_ENV || 'development',
    port: Number(raw.PORT || 3000),
    publicApiUrl: raw.PUBLIC_API_URL || `http://localhost:${raw.PORT || 3000}`,
    publicWebUrl: raw.PUBLIC_WEB_URL || 'http://localhost:5173',
    corsOrigins,
    ownerEmails,
    jsonDbDir: dbDir,
    backupIntervalMinutes: Number(raw.JSON_DB_BACKUP_INTERVAL_MINUTES || 30),
    maxBackups: Number(raw.JSON_DB_MAX_BACKUPS || 10),
    firebase: {
      projectId: raw.FIREBASE_PROJECT_ID || '',
      clientEmail: raw.FIREBASE_CLIENT_EMAIL || '',
      privateKey: (raw.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n')
    },
    ai: {
      defaultProvider: raw.AI_DEFAULT_PROVIDER || AI_PROVIDERS.GEMINI,
      geminiApiKey: raw.GEMINI_API_KEY || '',
      geminiModel: raw.GEMINI_MODEL || 'gemini-2.5-flash',
      metaApiKey: raw.META_API_KEY || '',
      metaApiBaseUrl: raw.META_API_BASE_URL || 'https://api.llama.com/v1',
      metaModel: raw.META_MODEL || 'Llama-4-Maverick-17B-128E-Instruct-FP8',
      customBaseUrl: raw.CUSTOM_AI_BASE_URL || '',
      customApiKey: raw.CUSTOM_AI_API_KEY || '',
      customModel: raw.CUSTOM_AI_MODEL || ''
    },
    livekit: {
      url: raw.LIVEKIT_URL || '',
      apiKey: raw.LIVEKIT_API_KEY || '',
      apiSecret: raw.LIVEKIT_API_SECRET || ''
    },
    s3: {
      endpoint: raw.S3_ENDPOINT || '',
      region: raw.S3_REGION || 'auto',
      bucket: raw.S3_BUCKET || '',
      accessKey: raw.S3_ACCESS_KEY || '',
      secretKey: raw.S3_SECRET_KEY || '',
      publicBaseUrl: raw.S3_PUBLIC_BASE_URL || ''
    },
    expoAccessToken: raw.EXPO_ACCESS_TOKEN || ''
  };
}
