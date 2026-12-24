import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle
} from 'react-native';
import { useColorScheme } from 'react-native';
import { Sparkles, DownloadCloud, X } from 'lucide-react-native';
import { resolveTheme, type DigitalTheme } from '@/theme';
import { useAppStore } from '@/stores/appStore';
import { STRINGS } from '@/i18n';
import { applyOtaUpdateNow } from '@/services/updates';

export function useDigitalTheme(): DigitalTheme {
  const mode = useAppStore((s) => s.themeMode);
  const accent = useAppStore((s) => s.accentColor);
  const scheme = useColorScheme();
  return resolveTheme(mode, scheme, accent);
}

export function useStrings() {
  const locale = useAppStore((s) => s.locale);
  return { t: STRINGS[locale], locale, isRtl: locale === 'ar' };
}

export function Avatar({
  name,
  size = 46,
  isAi = false
}: {
  name: string;
  size?: number;
  isAi?: boolean;
}) {
  const theme = useDigitalTheme();
  const initials = (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: isAi ? theme.colors.aiAccent : theme.colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      {isAi ? (
        <Sparkles color="#FFFFFF" size={size * 0.48} />
      ) : (
        <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: size * 0.36 }}>
          {initials}
        </Text>
      )}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  loading,
  variant = 'primary',
  icon,
  style
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'ai';
  icon?: React.ReactNode;
  style?: ViewStyle;
}) {
  const theme = useDigitalTheme();
  const bg =
    variant === 'secondary'
      ? theme.colors.surfaceAlt
      : variant === 'danger'
        ? theme.colors.danger
        : variant === 'ai'
          ? theme.colors.aiAccent
          : theme.colors.primary;
  const fg = variant === 'secondary' ? theme.colors.text : theme.colors.onPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: pressed || loading ? 0.85 : 1, borderRadius: theme.radius.lg },
        style
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <View style={styles.btnContent}>
          {icon}
          <Text style={[styles.btnText, { color: fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function AppInput(props: TextInputProps & { label?: string }) {
  const theme = useDigitalTheme();
  const { isRtl } = useStrings();
  return (
    <View style={{ gap: 6 }}>
      {props.label ? (
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600', textAlign: isRtl ? 'right' : 'left' }}>
          {props.label}
        </Text>
      ) : null}
      <TextInput
        {...props}
        placeholderTextColor={theme.colors.textMuted}
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.surfaceAlt,
            color: theme.colors.text,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.md,
            textAlign: isRtl ? 'right' : 'left'
          },
          props.style
        ]}
      />
    </View>
  );
}

export function OtaUpdateBanner() {
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const otaReady = useAppStore((s) => s.otaReady);
  const dismissed = useAppStore((s) => s.otaDismissed);
  const dismiss = useAppStore((s) => s.dismissOtaBanner);

  if (!otaReady || dismissed) return null;
  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: theme.colors.aiSoft, borderColor: theme.colors.aiAccent }
      ]}
    >
      <DownloadCloud color={theme.colors.aiAccent} size={20} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 13 }}>{t.ota.title}</Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{t.ota.body}</Text>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
          <Pressable onPress={() => applyOtaUpdateNow()}>
            <Text style={{ color: theme.colors.aiAccent, fontWeight: '700', fontSize: 12 }}>{t.ota.restartNow}</Text>
          </Pressable>
          <Pressable onPress={dismiss}>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{t.ota.later}</Text>
          </Pressable>
        </View>
      </View>
      <Pressable onPress={dismiss} hitSlop={10}>
        <X color={theme.colors.textMuted} size={18} />
      </Pressable>
    </View>
  );
}

export function EmptyState({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) {
  const theme = useDigitalTheme();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 }}>
      {icon}
      <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 16, textAlign: 'center' }}>{title}</Text>
      {subtitle ? (
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13, textAlign: 'center' }}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center'
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700'
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    margin: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1
  }
});
