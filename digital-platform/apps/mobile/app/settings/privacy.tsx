import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { DigitalApi } from '@/services/api';
import { useAppStore } from '@/stores/appStore';
import { PrimaryButton, useDigitalTheme } from '@/components/UI';

export default function PrivacySettingsScreen() {
  const theme = useDigitalTheme();
  const settings = useAppStore((s) => s.settings);
  const [readReceipts, setReadReceipts] = useState(settings?.privacy?.readReceipts !== false);
  const [silenceUnknown, setSilenceUnknown] = useState(Boolean(settings?.privacy?.silenceUnknownCallers));

  async function save() {
    await DigitalApi.updateSettings({
      privacy: {
        ...(settings?.privacy || {
          lastSeen: 'everyone',
          online: 'everyone',
          profilePhoto: 'everyone',
          about: 'everyone',
          status: 'everyone',
          groups: 'everyone'
        }),
        readReceipts,
        silenceUnknownCallers: silenceUnknown
      }
    });
    Alert.alert('تم الحفظ', 'تم تحديث إعدادات الخصوصية على الخادم.');
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.row}>
        <Text style={{ color: theme.colors.text, fontWeight: '600' }}>إيصالات القراءة</Text>
        <Switch value={readReceipts} onValueChange={setReadReceipts} />
      </View>
      <View style={styles.row}>
        <Text style={{ color: theme.colors.text, fontWeight: '600' }}>كتم المتصلين غير المعروفين</Text>
        <Switch value={silenceUnknown} onValueChange={setSilenceUnknown} />
      </View>
      <PrimaryButton label="حفظ الخصوصية" onPress={save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, gap: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }
});
