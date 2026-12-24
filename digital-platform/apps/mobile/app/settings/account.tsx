import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PrimaryButton, useDigitalTheme, useStrings } from '@/components/UI';
import { FirebaseAuthService } from '@/services/firebase';
import { DigitalApi } from '@/services/api';
import { useAppStore } from '@/stores/appStore';

export default function AccountSettingsScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const user = useAppStore((s) => s.user);
  const setSession = useAppStore((s) => s.setSession);

  async function logout() {
    await FirebaseAuthService.signOut();
    setSession(null, null);
    router.replace('/onboarding');
  }

  async function deleteAccount() {
    Alert.alert('حذف الحساب نهائياً', 'سيتم تعطيل حسابك وإزالة جلساتك والأجهزة المرتبطة.', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف الحساب',
        style: 'destructive',
        onPress: async () => {
          await DigitalApi.deleteAccount();
          await FirebaseAuthService.signOut();
          setSession(null, null);
          router.replace('/onboarding');
        }
      }
    ]);
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>البريد الإلكتروني</Text>
        <Text style={{ color: theme.colors.text, fontWeight: '700' }}>{user?.email}</Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 8 }}>المعرّف الفريد</Text>
        <Text style={{ color: theme.colors.text, fontSize: 12 }}>{user?.id}</Text>
      </View>
      <PrimaryButton label="تعديل الملف الشخصي" variant="secondary" onPress={() => router.push('/profile')} />
      <PrimaryButton label={t.auth.logout} variant="secondary" onPress={logout} />
      <PrimaryButton label="حذف الحساب" variant="danger" onPress={deleteAccount} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, gap: 14 },
  card: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 4 }
});
