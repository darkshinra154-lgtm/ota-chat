import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppInput, PrimaryButton, useDigitalTheme } from '@/components/UI';
import { DigitalApi } from '@/services/api';

export default function CreateGroupScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [requireApproval, setRequireApproval] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!name.trim()) return Alert.alert('تنبيه', 'أدخل اسم المجموعة.');
    setLoading(true);
    try {
      const { group } = await DigitalApi.createGroup({ name, description, requireJoinApproval: requireApproval });
      router.replace({ pathname: '/chats/[id]', params: { id: group.id, title: group.name, type: 'group' } });
    } catch (err: any) {
      Alert.alert('خطأ', err?.message || 'تعذر إنشاء المجموعة.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppInput label="اسم المجموعة" value={name} onChangeText={setName} />
      <AppInput label="وصف المجموعة" value={description} onChangeText={setDescription} multiline />
      <View style={styles.switchRow}>
        <Text style={{ color: theme.colors.text, fontWeight: '600' }}>طلب موافقة المشرفين للانضمام</Text>
        <Switch value={requireApproval} onValueChange={setRequireApproval} />
      </View>
      <PrimaryButton label="إنشاء المجموعة (مع دعم @AI)" loading={loading} onPress={handleCreate} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, gap: 16 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }
});
