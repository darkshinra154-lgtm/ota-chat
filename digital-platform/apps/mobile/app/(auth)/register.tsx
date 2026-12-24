import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { AppInput, PrimaryButton, useDigitalTheme, useStrings } from '@/components/UI';
import { SupabaseAuthService } from '@/services/supabase';

export default function RegisterScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const { t } = useStrings();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!email.trim() || password.length < 6) {
      Alert.alert('تنبيه', 'أدخل بريداً صحيحاً وكلمة مرور من 6 أحرف على الأقل.');
      return;
    }
    if (password !== confirm) {
      Alert.alert('تنبيه', 'كلمتا المرور غير متطابقتين.');
      return;
    }
    setLoading(true);
    try {
      await SupabaseAuthService.registerWithEmail(email, password);
      router.replace('/(auth)/verify-email');
    } catch (err: any) {
      Alert.alert('فشل إنشاء الحساب', err?.message || 'حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={{ color: theme.colors.text, fontSize: 24, fontWeight: '800' }}>{t.auth.register}</Text>
      <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>{t.auth.noSmsNote}</Text>
      <AppInput label={t.auth.email} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <AppInput label={t.auth.password} value={password} onChangeText={setPassword} secureTextEntry />
      <AppInput label={t.auth.confirmPassword} value={confirm} onChangeText={setConfirm} secureTextEntry />
      <PrimaryButton label={t.auth.register} loading={loading} onPress={handleRegister} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, gap: 16 }
});
