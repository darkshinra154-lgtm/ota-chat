import { createClient } from '@supabase/supabase-js';

/**
 * Verifies Supabase Auth access tokens directly via Supabase API.
 * Only requires SUPABASE_URL and SUPABASE_ANON_KEY (no private key blobs!).
 * Phone/SMS authentication providers are strictly rejected by policy.
 */
export function createSupabaseVerifier(env, customVerifier = null) {
  const hasCredentials = Boolean(env.supabase?.url && env.supabase?.anonKey);
  const client =
    !customVerifier && hasCredentials
      ? createClient(env.supabase.url, env.supabase.anonKey, {
          auth: { persistSession: false, autoRefreshToken: false }
        })
      : null;

  const adminClient =
    !customVerifier && env.supabase?.url && env.supabase?.serviceRoleKey
      ? createClient(env.supabase.url, env.supabase.serviceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false }
        })
      : null;

  return {
    isConfigured: Boolean(customVerifier || client),
    async verifyAccessToken(accessToken) {
      if (!accessToken || typeof accessToken !== 'string') {
        const err = new Error('Missing Supabase access token');
        err.status = 401;
        throw err;
      }

      if (customVerifier) {
        return normalizeAndValidate(await customVerifier(accessToken));
      }

      if (!client) {
        const err = new Error(
          'Supabase Auth is not configured on the server. Set SUPABASE_URL and SUPABASE_ANON_KEY in server/.env.'
        );
        err.status = 503;
        throw err;
      }

      const { data, error } = await client.auth.getUser(accessToken);
      if (error || !data?.user) {
        const err = new Error(`Invalid or expired Supabase token: ${error?.message || 'unauthorized'}`);
        err.status = 401;
        throw err;
      }

      return normalizeAndValidate(data.user);
    },

    async deleteAuthUser(supabaseUid) {
      if (!adminClient || !supabaseUid) return { deleted: false, reason: 'service_role_not_configured' };
      const { error } = await adminClient.auth.admin.deleteUser(supabaseUid);
      if (error) return { deleted: false, reason: error.message };
      return { deleted: true };
    }
  };
}

function normalizeAndValidate(user) {
  const provider = user?.app_metadata?.provider || user?.provider || '';
  const providers = Array.isArray(user?.app_metadata?.providers) ? user.app_metadata.providers : [];
  if (provider === 'phone' || (providers.length === 1 && providers[0] === 'phone') || (!user?.email && user?.phone)) {
    const err = new Error('Phone / SMS authentication is strictly prohibited on Digital.');
    err.status = 403;
    throw err;
  }

  const uid = user?.id || user?.uid;
  const email = user?.email;
  if (!uid || !email) {
    const err = new Error('Supabase user must include a valid id and email.');
    err.status = 401;
    throw err;
  }

  return {
    uid,
    email: String(email).toLowerCase(),
    emailVerified: Boolean(user?.email_confirmed_at || user?.confirmed_at || user?.emailVerified || user?.email_verified),
    name: user?.user_metadata?.full_name || user?.user_metadata?.name || user?.name || email.split('@')[0],
    picture: user?.user_metadata?.avatar_url || user?.user_metadata?.picture || user?.picture || null,
    provider
  };
}
