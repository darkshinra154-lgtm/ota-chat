import { AI_PROVIDERS } from '@digital/shared';

/**
 * Provider-agnostic AI router supporting:
 * - Google Gemini REST API
 * - Meta / Llama OpenAI-compatible API
 * - Custom OpenAI-compatible provider
 *
 * Zero hardcoded API keys — secrets come strictly from server env.
 * Switching providers is controlled via application_settings from the Owner Dashboard.
 */
export function createAiProviderRouter(env, customAdapter = null) {
  return {
    getProviderStatus() {
      return {
        [AI_PROVIDERS.GEMINI]: { configured: Boolean(env.ai.geminiApiKey || customAdapter) },
        [AI_PROVIDERS.META_LLAMA]: { configured: Boolean(env.ai.metaApiKey || customAdapter) },
        [AI_PROVIDERS.CUSTOM_OPENAI]: {
          configured: Boolean((env.ai.customBaseUrl && env.ai.customApiKey) || customAdapter)
        }
      };
    },

    async generate({ provider, model, systemPrompt, messages, maxTokens = 1024 }) {
      if (customAdapter) {
        return customAdapter({ provider, model, systemPrompt, messages, maxTokens });
      }

      if (provider === AI_PROVIDERS.GEMINI) {
        return callGemini(env, model || env.ai.geminiModel, systemPrompt, messages, maxTokens);
      }
      if (provider === AI_PROVIDERS.META_LLAMA) {
        return callOpenAiCompatible({
          baseUrl: env.ai.metaApiBaseUrl,
          apiKey: env.ai.metaApiKey,
          model: model || env.ai.metaModel,
          systemPrompt,
          messages,
          maxTokens
        });
      }
      if (provider === AI_PROVIDERS.CUSTOM_OPENAI) {
        return callOpenAiCompatible({
          baseUrl: env.ai.customBaseUrl,
          apiKey: env.ai.customApiKey,
          model: model || env.ai.customModel,
          systemPrompt,
          messages,
          maxTokens
        });
      }
      throw new Error(`Unsupported AI provider: ${provider}`);
    }
  };
}

async function callGemini(env, model, systemPrompt, messages, maxTokens) {
  if (!env.ai.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '') }]
  }));
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(env.ai.geminiApiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
      contents,
      generationConfig: { maxOutputTokens: maxTokens, temperature: 0.6 }
    })
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 240)}`);
  }
  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text)
      .filter(Boolean)
      .join('\n') || '';
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }
  return {
    text,
    provider: AI_PROVIDERS.GEMINI,
    model,
    usage: data?.usageMetadata || null
  };
}

async function callOpenAiCompatible({ baseUrl, apiKey, model, systemPrompt, messages, maxTokens }) {
  if (!baseUrl || !apiKey) {
    throw new Error('AI provider base URL or API key is not configured on the server.');
  }
  const endpoint = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
  const payloadMessages = [];
  if (systemPrompt) payloadMessages.push({ role: 'system', content: systemPrompt });
  for (const m of messages) {
    payloadMessages.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') });
  }
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: payloadMessages,
      max_tokens: maxTokens,
      temperature: 0.6
    })
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`AI provider HTTP ${res.status}: ${errText.slice(0, 240)}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content?.trim() || '';
  if (!text) {
    throw new Error('AI provider returned an empty response.');
  }
  return {
    text,
    provider: baseUrl,
    model,
    usage: data?.usage || null
  };
}
