import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { AppInput, Avatar, PrimaryButton, useDigitalTheme } from '@/components/UI';
import { useAppStore } from '@/stores/appStore';
import { DigitalApi } from '@/services/api';

export default function ProfileScreen() {
  const theme = useDigitalTheme();
  const user = useAppStore((s) => s.user);
  const setSession = useAppStore((s) => s.setSession);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [about, setAbout] = useState(user?.about || '');

  async function save() {
    await DigitalApi.updateProfile({ displayName, username, about });
    const fresh = await DigitalApi.getMe();
    setSession(fresh.user, fresh.settings);
    Alert.alert('تم الحفظ', 'تم تحديث ملفك الشخصي بنجاح.');
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={{ alignItems: 'center', marginBottom: 8 }}>
        <Avatar name={displayName || 'D'} size={86} />
      </View>
      <AppInput label="الاسم الكامل" value={displayName} onChangeText={setDisplayName} />
      <AppInput label="اسم المستخدم الفريد" value={username} onChangeText={setUsername} autoCapitalize="none" />
      <AppInput label="النبذة" value={about} onChangeText={setAbout} multiline />
      <PrimaryButton label="حفظ التعديلات" onPress={save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ container: { flexGrow: 1, padding: 20, gap: 16 } });
