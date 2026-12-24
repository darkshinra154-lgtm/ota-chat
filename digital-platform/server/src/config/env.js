import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AI_PROVIDERS } from '@digital/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '../..');

const DEFAULT_STUN_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' }
];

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

  const uploadsDir = raw.UPLOADS_DIR
    ? path.resolve(serverRoot, raw.UPLOADS_DIR)
    : path.resolve(serverRoot, 'uploads');

  // Optional custom TURN server if user ever needs relay behind strict NATs
  const iceServers = [...DEFAULT_STUN_SERVERS];
  if (raw.TURN_URL) {
    iceServers.push({
      urls: raw.TURN_URL,
      ...(raw.TURN_USERNAME ? { username: raw.TURN_USERNAME } : {}),
      ...(raw.TURN_CREDENTIAL ? { credential: raw.TURN_CREDENTIAL } : {})
    });
  }

  return {
    nodeEnv: raw.NODE_ENV || 'development',
    port: Number(raw.PORT || 3000),
    publicApiUrl: raw.PUBLIC_API_URL || `http://localhost:${raw.PORT || 3000}`,
    publicWebUrl: raw.PUBLIC_WEB_URL || 'http://localhost:5173',
    corsOrigins,
    ownerEmails,
    jsonDbDir: dbDir,
    uploadsDir,
    backupIntervalMinutes: Number(raw.JSON_DB_BACKUP_INTERVAL_MINUTES || 30),
    maxBackups: Number(raw.JSON_DB_MAX_BACKUPS || 10),
    supabase: {
      url: raw.SUPABASE_URL || '',
      anonKey: raw.SUPABASE_ANON_KEY || '',
      serviceRoleKey: raw.SUPABASE_SERVICE_ROLE_KEY || ''
    },
    webrtc: {
      iceServers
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
    expoAccessToken: raw.EXPO_ACCESS_TOKEN || ''
  };
}
