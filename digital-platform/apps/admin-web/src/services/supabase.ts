import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isAdminSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let client: SupabaseClient | null = null;

export function getAdminSupabase(): SupabaseClient | null {
  if (!isAdminSupabaseConfigured) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  }
  return client;
}

export async function loginAdminWithGoogle() {
  const supabase = getAdminSupabase();
  if (!supabase) throw new Error('أضف VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY في ملف .env');
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin }
  });
  if (error) throw error;
}

export async function loginAdminWithEmail(email: string, password: string) {
  const supabase = getAdminSupabase();
  if (!supabase) throw new Error('أضف VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY في ملف .env');
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  return data;
}

export async function logoutAdmin() {
  const supabase = getAdminSupabase();
  if (supabase) await supabase.auth.signOut();
}

export async function getAdminAccessToken(): Promise<string | null> {
  const supabase = getAdminSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export function subscribeAdminAuth(cb: (session: Session | null) => void): () => void {
  const supabase = getAdminSupabase();
  if (!supabase) {
    cb(null);
    return () => {};
  }
  supabase.auth.getSession().then(({ data }) => cb(data.session));
  const { data } = supabase.auth.onAuthStateChange((_event, session) => cb(session));
  return () => data.subscription.unsubscribe();
}
