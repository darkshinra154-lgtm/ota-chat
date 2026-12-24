import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Mail, Lock, Globe } from 'lucide-react-native';
import { AppInput, PrimaryButton, useDigitalTheme, useStrings } from '@/components/UI';
import { SupabaseAuthService } from '@/services/supabase';
import { DigitalApi } from '@/services/api';
import { useAppStore } from '@/stores/appStore';

export default function LoginScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const setSession = useAppStore((s) => s.setSession);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleEmailLogin() {
    if (!email.trim() || !password) {
      Alert.alert('تنبيه', 'أدخل البريد الإلكتروني وكلمة المرور.');
      return;
    }
    setLoading(true);
    try {
      const sbUser = await SupabaseAuthService.loginWithEmail(email, password);
      const { user, settings } = await DigitalApi.getMe();
      setSession(user, settings);
      if (!sbUser?.email_confirmed_at) router.replace('/(auth)/verify-email');
      else router.replace('/(tabs)');
    } catch (err: any) {
      Alert.alert('فشل تسجيل الدخول', err?.message || 'تحقق من البيانات أو إعدادات Supabase.');
    } finally {
      setLoading(false);
    }
  }

  async function handleMagicLink() {
    if (!email.trim()) {
      Alert.alert('تنبيه', 'اكتب بريدك الإلكتروني أولاً لإرسال رابط الدخول.');
      return;
    }
    try {
      await SupabaseAuthService.sendMagicLink(email);
      Alert.alert('تم الإرسال', 'تحقق من صندوق الوارد لفتح رابط الدخول.');
    } catch (err: any) {
      Alert.alert('خطأ', err?.message || 'تعذّر إرسال الرابط.');
    }
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={{ color: theme.colors.text, fontSize: 26, fontWeight: '800' }}>{t.auth.login}</Text>
      <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>{t.auth.noSmsNote}</Text>

      <PrimaryButton
        label={t.auth.google}
        variant="secondary"
        icon={<Globe size={18} color={theme.colors.primary} />}
        onPress={() => router.push('/(auth)/google-auth')}
      />

      <View style={styles.divider}>
        <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
        <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>أو بالبريد الإلكتروني</Text>
        <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
      </View>

      <AppInput label={t.auth.email} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <AppInput label={t.auth.password} value={password} onChangeText={setPassword} secureTextEntry />

      <PrimaryButton
        label={t.auth.login}
        loading={loading}
        icon={<Lock size={16} color="#fff" />}
        onPress={handleEmailLogin}
      />

      <PrimaryButton
        label={t.auth.emailLink}
        variant="secondary"
        icon={<Mail size={16} color={theme.colors.primary} />}
        onPress={handleMagicLink}
      />

      <View style={styles.links}>
        <Pressable onPress={() => router.push('/(auth)/forgot-password')}>
          <Text style={{ color: theme.colors.primary, fontWeight: '600' }}>{t.auth.forgot}</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/(auth)/register')}>
          <Text style={{ color: theme.colors.primary, fontWeight: '600' }}>{t.auth.register}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, gap: 16 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flex: 1, height: 1 },
  links: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }
});
