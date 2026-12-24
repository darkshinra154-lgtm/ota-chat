import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { FirebaseAuthService, getFirebaseAuth } from '@/services/firebase';
import { PrimaryButton, useDigitalTheme, useStrings } from '@/components/UI';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const [loading, setLoading] = useState(false);

  async function checkVerified() {
    setLoading(true);
    try {
      const user = getFirebaseAuth()?.currentUser;
      await user?.reload();
      if (user?.emailVerified) router.replace('/(auth)/profile-setup');
      else Alert.alert('لم يتم التحقق بعد', 'افتح الرابط المرسل إلى بريدك الإلكتروني ثم اضغط مرة أخرى.');
    } catch (err: any) {
      Alert.alert('خطأ', err?.message || 'تعذر التحقق.');
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    try {
      await FirebaseAuthService.resendVerificationEmail();
      Alert.alert('تم الإرسال', 'أعدنا إرسال رابط التحقق إلى بريدك الإلكتروني.');
    } catch (err: any) {
      Alert.alert('خطأ', err?.message || 'تعذر إعادة الإرسال.');
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <MailCheck size={56} color={theme.colors.primary} />
      <Text style={{ color: theme.colors.text, fontSize: 22, fontWeight: '800', textAlign: 'center' }}>
        {t.auth.verifyEmail}
      </Text>
      <Text style={{ color: theme.colors.textSecondary, textAlign: 'center', fontSize: 14 }}>
        أرسلنا رابط تحقق إلى بريدك الإلكتروني عبر Firebase. بعد التأكيد اضغط متابعة.
      </Text>
      <PrimaryButton label="تأكيد ومتابعة" loading={loading} onPress={checkVerified} style={{ width: '100%' }} />
      <PrimaryButton label={t.auth.resendVerify} variant="secondary" onPress={resend} style={{ width: '100%' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }
});
