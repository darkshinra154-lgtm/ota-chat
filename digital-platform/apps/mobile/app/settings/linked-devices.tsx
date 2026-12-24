import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DigitalApi } from '@/services/api';
import { AppInput, PrimaryButton, useDigitalTheme } from '@/components/UI';

export default function LinkedDevicesScreen() {
  const theme = useDigitalTheme();
  const [devices, setDevices] = useState<any[]>([]);
  const [code, setCode] = useState('');

  const load = () => DigitalApi.getLinkedDevices().then(setDevices).catch(() => {});
  useEffect(() => {
    load();
  }, []);

  async function pair() {
    try {
      await DigitalApi.linkDevice({ label: 'جلسة ويب', pairingCode: code });
      setCode('');
      load();
      Alert.alert('تم الربط', 'تمت إضافة الجهاز بنجاح.');
    } catch (err: any) {
      Alert.alert('خطأ', err?.message || 'رمز الربط غير صالح.');
    }
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppInput label="رمز ربط QR" placeholder="أدخل رمز الربط..." value={code} onChangeText={setCode} />
      <PrimaryButton label="الموافقة وربط الجهاز" onPress={pair} />

      {devices.map((d) => (
        <View key={d.id} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={{ color: theme.colors.text, fontWeight: '700' }}>{d.label}</Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>آخر مزامنة: {new Date(d.lastSyncedAt).toLocaleString()}</Text>
          <PrimaryButton
            label="إلغاء الربط"
            variant="danger"
            onPress={() => DigitalApi.unlinkDevice(d.id).then(load)}
            style={{ marginTop: 8 }}
          />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, gap: 14 },
  card: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 4 }
});
