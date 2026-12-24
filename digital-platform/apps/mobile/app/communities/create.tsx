import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { AppInput, PrimaryButton, useDigitalTheme } from '@/components/UI';
import { DigitalApi } from '@/services/api';

export default function CreateCommunityScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  async function submit() {
    if (!name.trim()) return Alert.alert('تنبيه', 'أدخل اسم المجتمع.');
    const comm = await DigitalApi.createCommunity({ name, description });
    router.replace({ pathname: '/communities/[id]', params: { id: comm.id } });
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppInput label="اسم المجتمع" value={name} onChangeText={setName} />
      <AppInput label="الوصف" value={description} onChangeText={setDescription} multiline />
      <PrimaryButton label="إنشاء المجتمع" onPress={submit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ container: { flexGrow: 1, padding: 20, gap: 14 } });
