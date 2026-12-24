import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { AppInput, PrimaryButton, useDigitalTheme } from '@/components/UI';
import { DigitalApi } from '@/services/api';

export default function CreateChannelScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [description, setDescription] = useState('');

  async function create() {
    if (!name.trim() || !handle.trim()) return Alert.alert('تنبيه', 'أدخل اسم القناة والمعرف.');
    const ch = await DigitalApi.createChannel({ name, handle, description });
    router.replace({ pathname: '/channels/[id]', params: { id: ch.id } });
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppInput label="اسم القناة" value={name} onChangeText={setName} />
      <AppInput label="الرابط المخصص (handle)" value={handle} onChangeText={setHandle} autoCapitalize="none" />
      <AppInput label="وصف القناة" value={description} onChangeText={setDescription} multiline />
      <PrimaryButton label="إنشاء القناة" onPress={create} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ container: { flexGrow: 1, padding: 20, gap: 14 } });
