import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Globe } from 'lucide-react-native';
import { SupabaseAuthService } from '@/services/supabase';
import { DigitalApi } from '@/services/api';
import { useAppStore } from '@/stores/appStore';
import { PrimaryButton, useDigitalTheme, useStrings } from '@/components/UI';

export default function GoogleAuthScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const setSession = useAppStore((s) => s.setSession);
  const [loading, setLoading] = useState(false);

  async function handleGoogle() {
    setLoading(true);
    try {
      const sbUser = await SupabaseAuthService.loginWithGoogle();
      if (!sbUser) return;
      const { user, settings } = await DigitalApi.getMe();
      setSession(user, settings);
      if (!user.username) router.replace('/(auth)/profile-setup');
      else router.replace('/(tabs)');
    } catch (err: any) {
      Alert.alert('فشل مصادقة Google', err?.message || 'تأكد من تفعيل مزود Google في Supabase.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.circle, { backgroundColor: theme.colors.primarySoft }]}>
        <Globe size={44} color={theme.colors.primary} />
      </View>
      <Text style={{ color: theme.colors.text, fontSize: 22, fontWeight: '800', textAlign: 'center' }}>
        {t.auth.google}
      </Text>
      <Text style={{ color: theme.colors.textSecondary, fontSize: 13, textAlign: 'center' }}>
        تسجيل دخول Google يتم مباشرة عبر Supabase Auth دون الحاجة لأي Google Client IDs إضافية داخل التطبيق.
      </Text>
      <PrimaryButton
        label={t.auth.google}
        loading={loading}
        onPress={handleGoogle}
        style={{ width: '100%', marginTop: 12 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  circle: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' }
});
