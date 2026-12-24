import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { AppInput, PrimaryButton, useDigitalTheme, useStrings } from '@/components/UI';
import { DigitalApi } from '@/services/api';
import { useAppStore } from '@/stores/appStore';

export default function ProfileSetupScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const user = useAppStore((s) => s.user);
  const setSession = useAppStore((s) => s.setSession);

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [about, setAbout] = useState(user?.about || 'أستخدم تطبيق ديجيتال');
  const [loading, setLoading] = useState(false);

  async function save() {
    if (!displayName.trim() || username.trim().length < 3) {
      Alert.alert('تنبيه', 'أدخل الاسم واسم مستخدم فريد (3 أحرف على الأقل).');
      return;
    }
    setLoading(true);
    try {
      await DigitalApi.updateProfile({ displayName, username, about });
      const fresh = await DigitalApi.getMe();
      setSession(fresh.user, fresh.settings);
      router.replace('/(tabs)');
    } catch (err: any) {
      Alert.alert('تعذر الحفظ', err?.message || 'حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={{ color: theme.colors.text, fontSize: 24, fontWeight: '800' }}>{t.auth.setupProfile}</Text>
      <AppInput label={t.auth.displayName} value={displayName} onChangeText={setDisplayName} />
      <AppInput label={t.auth.username} value={username} onChangeText={setUsername} autoCapitalize="none" />
      <AppInput label={t.auth.about} value={about} onChangeText={setAbout} multiline />
      <PrimaryButton label={t.auth.saveContinue} loading={loading} onPress={save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, gap: 16 }
});
