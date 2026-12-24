import {
  AI_ASSISTANT_ENTITY,
  AI_PROVIDERS,
  APP_BRAND,
  DEFAULT_FEATURE_FLAGS,
  DEFAULT_LIMITS,
  USER_ROLES,
  ACCOUNT_STATUS
} from '@digital/shared';

export const CURRENT_SCHEMA_VERSION = 1;

/**
 * Seeds ONLY system configuration records (NO fake/mock user or chat data).
 */
export async function runMigrations(store, env) {
  const meta = await store.findById('_meta', 'schema_version');
  if (!meta) {
    await store.upsert('_meta', 'schema_version', {
      version: CURRENT_SCHEMA_VERSION,
      app: APP_BRAND.id,
      engine: 'json-atomic-store',
      migratedAt: new Date().toISOString()
    });
  }

  // Ensure the system AI assistant entity exists for authentic @AI mentions
  await store.upsert('users', AI_ASSISTANT_ENTITY.id, {
    supabaseUid: AI_ASSISTANT_ENTITY.id,
    email: 'ai@digital.system',
    emailVerified: true,
    role: USER_ROLES.BOT,
    status: ACCOUNT_STATUS.ACTIVE,
    isSystemBot: true
  });

  await store.upsert('user_profiles', AI_ASSISTANT_ENTITY.id, {
    userId: AI_ASSISTANT_ENTITY.id,
    displayName: AI_ASSISTANT_ENTITY.displayNameAr,
    displayNameEn: AI_ASSISTANT_ENTITY.displayNameEn,
    username: AI_ASSISTANT_ENTITY.username,
    avatarUrl: null,
    about: 'مساعد ديجيتال الذكي داخل المحادثات والمجموعات (@AI)',
    isSystemBot: true
  });

  // Seed default feature flags if absent
  for (const [key, enabled] of Object.entries(DEFAULT_FEATURE_FLAGS)) {
    const existing = await store.findById('feature_flags', key);
    if (!existing) {
      await store.insert('feature_flags', {
        id: key,
        key,
        enabled: Boolean(enabled),
        description: `Feature flag for ${key}`
      });
    }
  }

  // Seed default application settings (Remote Config) if absent
  const existingSettings = await store.findById('application_settings', 'global');
  if (!existingSettings) {
    await store.insert('application_settings', {
      id: 'global',
      appVersion: '1.0.0',
      apiVersion: APP_BRAND.apiVersion,
      minSupportedAppVersion: APP_BRAND.minSupportedAppVersion,
      runtimeVersion: APP_BRAND.runtimeVersion,
      maintenanceMode: false,
      announcement: null,
      limits: { ...DEFAULT_LIMITS },
      aiEnabled: true,
      activeAiProvider: env.ai.defaultProvider || AI_PROVIDERS.GEMINI,
      activeAiModel:
        env.ai.defaultProvider === AI_PROVIDERS.META_LLAMA
          ? env.ai.metaModel
          : env.ai.defaultProvider === AI_PROVIDERS.CUSTOM_OPENAI
            ? env.ai.customModel
            : env.ai.geminiModel
    });
  }

  // Seed AI provider registry (no API keys stored inside JSON DB!)
  const providers = [
    {
      id: AI_PROVIDERS.GEMINI,
      name: 'Google Gemini API',
      enabled: true,
      defaultModel: env.ai.geminiModel,
      supportsVision: true,
      supportsAudio: true,
      supportsStreaming: false
    },
    {
      id: AI_PROVIDERS.META_LLAMA,
      name: 'Meta / Llama Models API',
      enabled: true,
      defaultModel: env.ai.metaModel,
      supportsVision: true,
      supportsAudio: false,
      supportsStreaming: false
    },
    {
      id: AI_PROVIDERS.CUSTOM_OPENAI,
      name: 'Custom OpenAI-Compatible Provider',
      enabled: Boolean(env.ai.customBaseUrl),
      defaultModel: env.ai.customModel || 'custom-model',
      supportsVision: false,
      supportsAudio: false,
      supportsStreaming: false
    }
  ];

  for (const provider of providers) {
    const existing = await store.findById('ai_providers', provider.id);
    if (!existing) {
      await store.insert('ai_providers', provider);
    }
  }
}
