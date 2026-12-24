import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { DigitalApi } from '@/services/api';
import { useAppStore } from '@/stores/appStore';
import { PrimaryButton, useDigitalTheme } from '@/components/UI';

export default function NotificationSettingsScreen() {
  const theme = useDigitalTheme();
  const settings = useAppStore((s) => s.settings);
  const [messages, setMessages] = useState(settings?.notifications?.messages !== false);
  const [groups, setGroups] = useState(settings?.notifications?.groups !== false);
  const [calls, setCalls] = useState(settings?.notifications?.calls !== false);
  const [sound, setSound] = useState(settings?.notifications?.sound !== false);

  async function save() {
    await DigitalApi.updateSettings({
      notifications: { messages, groups, channels: true, calls, sound, vibration: true }
    });
    Alert.alert('تم الحفظ', 'تم تحديث تفضيلات الإشعارات.');
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      {[
        ['إشعارات الرسائل', messages, setMessages],
        ['إشعارات المجموعات', groups, setGroups],
        ['إشعارات المكالمات', calls, setCalls],
        ['الصوت', sound, setSound]
      ].map(([label, val, setter]: any) => (
        <View key={label} style={styles.row}>
          <Text style={{ color: theme.colors.text, fontWeight: '600' }}>{label}</Text>
          <Switch value={val} onValueChange={setter} />
        </View>
      ))}
      <PrimaryButton label="حفظ الإعدادات" onPress={save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, gap: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }
});
