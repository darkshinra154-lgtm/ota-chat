import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { MOBILE_ENV, isSupabaseConfigured } from '@/config/env';

WebBrowser.maybeCompleteAuthSession();

const secureStorageAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key)
};

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createClient(MOBILE_ENV.supabaseUrl, MOBILE_ENV.supabaseAnonKey, {
      auth: {
        storage: secureStorageAdapter,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false
      }
    });
  }
  return client;
}

export async function getFreshAccessToken(): Promise<string | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.access_token || null;
}

// NO Phone / SMS Authentication anywhere in Digital!
export const SupabaseAuthService = {
  isConfigured: isSupabaseConfigured,

  async registerWithEmail(email: string, password: string): Promise<User | null> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('أضف EXPO_PUBLIC_SUPABASE_URL و EXPO_PUBLIC_SUPABASE_ANON_KEY في ملف .env');
    const { data, error } = await sb.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: Linking.createURL('/(auth)/verify-email') }
    });
    if (error) throw new Error(error.message);
    return data.user;
  },

  async loginWithEmail(email: string, password: string): Promise<User | null> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('أضف EXPO_PUBLIC_SUPABASE_URL و EXPO_PUBLIC_SUPABASE_ANON_KEY في ملف .env');
    const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(error.message);
    return data.user;
  },

  async loginWithGoogle(): Promise<User | null> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('أضف EXPO_PUBLIC_SUPABASE_URL و EXPO_PUBLIC_SUPABASE_ANON_KEY في ملف .env');
    const redirectTo = Linking.createURL('/(auth)/google-auth');
    const { data, error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true }
    });
    if (error) throw new Error(error.message);
    if (!data?.url) return null;

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type === 'success' && result.url) {
      const parsed = new URL(result.url.replace('#', '?'));
      const accessToken = parsed.searchParams.get('access_token');
      const refreshToken = parsed.searchParams.get('refresh_token');
      if (accessToken && refreshToken) {
        const { data: sessionData, error: setErr } = await sb.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken
        });
        if (setErr) throw new Error(setErr.message);
        return sessionData.user;
      }
      const code = parsed.searchParams.get('code');
      if (code) {
        const { data: codeData, error: codeErr } = await sb.auth.exchangeCodeForSession(code);
        if (codeErr) throw new Error(codeErr.message);
        return codeData.user;
      }
    }
    return null;
  },

  async resendVerificationEmail(email: string): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase غير مُعد.');
    const { error } = await sb.auth.resend({ type: 'signup', email: email.trim() });
    if (error) throw new Error(error.message);
  },

  async resetPassword(email: string): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase غير مُعد.');
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${MOBILE_ENV.webUrl}/reset-password`
    });
    if (error) throw new Error(error.message);
  },

  async sendMagicLink(email: string): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase غير مُعد.');
    const { error } = await sb.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: Linking.createURL('/(auth)/login'), shouldCreateUser: true }
    });
    if (error) throw new Error(error.message);
  },

  async getCurrentUser(): Promise<User | null> {
    const sb = getSupabaseClient();
    if (!sb) return null;
    const { data } = await sb.auth.getUser();
    return data.user;
  },

  async signOut(): Promise<void> {
    const sb = getSupabaseClient();
    if (sb) await sb.auth.signOut();
  }
};
