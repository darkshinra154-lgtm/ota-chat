// Ultra-simple public config — ONLY 4 variables needed!
export const MOBILE_ENV = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000',
  webUrl: process.env.EXPO_PUBLIC_WEB_URL || 'http://localhost:5173',
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || ''
};

export const isSupabaseConfigured = Boolean(MOBILE_ENV.supabaseUrl && MOBILE_ENV.supabaseAnonKey);
