export type ThemeMode = 'system' | 'light' | 'dark';

export interface DigitalTheme {
  isDark: boolean;
  colors: {
    primary: string;
    primarySoft: string;
    onPrimary: string;
    aiAccent: string;
    aiSoft: string;
    background: string;
    surface: string;
    surfaceAlt: string;
    border: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    outgoingBubble: string;
    incomingBubble: string;
    danger: string;
    success: string;
    warning: string;
    unreadBadge: string;
    readTick: string;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    full: number;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
}

export const LIGHT_THEME: DigitalTheme = {
  isDark: false,
  colors: {
    primary: '#0F766E',
    primarySoft: '#CCFBF1',
    onPrimary: '#FFFFFF',
    aiAccent: '#6366F1',
    aiSoft: '#EEF2FF',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceAlt: '#F1F5F9',
    border: '#E2E8F0',
    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    outgoingBubble: '#D9F7F0',
    incomingBubble: '#FFFFFF',
    danger: '#DC2626',
    success: '#059669',
    warning: '#D97706',
    unreadBadge: '#0F766E',
    readTick: '#0284C7'
  },
  radius: { sm: 8, md: 12, lg: 16, xl: 22, full: 999 },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 }
};

export const DARK_THEME: DigitalTheme = {
  isDark: true,
  colors: {
    primary: '#2DD4BF',
    primarySoft: '#134E4A',
    onPrimary: '#042F2E',
    aiAccent: '#818CF8',
    aiSoft: '#1E1B4B',
    background: '#0B1220',
    surface: '#131D2E',
    surfaceAlt: '#1B273B',
    border: '#26344B',
    text: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#64748B',
    outgoingBubble: '#114B47',
    incomingBubble: '#182438',
    danger: '#F87171',
    success: '#34D399',
    warning: '#FBBF24',
    unreadBadge: '#2DD4BF',
    readTick: '#38BDF8'
  },
  radius: { sm: 8, md: 12, lg: 16, xl: 22, full: 999 },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 }
};

export function resolveTheme(mode: ThemeMode, systemScheme: 'light' | 'dark' | null | undefined, accent?: string): DigitalTheme {
  const dark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
  const base = dark ? DARK_THEME : LIGHT_THEME;
  if (!accent) return base;
  return { ...base, colors: { ...base.colors, primary: accent, unreadBadge: accent } };
}
