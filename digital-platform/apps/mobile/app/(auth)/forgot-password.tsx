import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { AppInput, PrimaryButton, useDigitalTheme, useStrings } from '@/components/UI';
import { SupabaseAuthService } from '@/services/supabase';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleReset() {
    if (!email.trim()) return Alert.alert('تنبيه', 'أدخل بريدك الإلكتروني.');
    setLoading(true);
    try {
      await SupabaseAuthService.resetPassword(email);
      Alert.alert('تم الإرسال', 'تحقق من بريدك الإلكتروني لإعادة تعيين كلمة المرور.');
      router.back();
    } catch (err: any) {
      Alert.alert('خطأ', err?.message || 'تعذر إرسال رابط إعادة التعيين.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={{ color: theme.colors.text, fontSize: 22, fontWeight: '800' }}>{t.auth.forgot}</Text>
      <AppInput label={t.auth.email} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <PrimaryButton label="إرسال رابط الاستعادة" loading={loading} onPress={handleReset} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, gap: 16 }
});
