import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppInput, PrimaryButton, useDigitalTheme } from '@/components/UI';
import { DigitalApi } from '@/services/api';
import { checkAndFetchOtaUpdate, applyOtaUpdateNow } from '@/services/updates';
import { useAppStore } from '@/stores/appStore';

export default function HelpCenterScreen() {
  const theme = useDigitalTheme();
  const remoteConfig = useAppStore((s) => s.remoteConfig);
  const [issue, setIssue] = useState('');

  async function report() {
    if (issue.trim().length < 5) return Alert.alert('تنبيه', 'اشرح المشكلة بإيجاز.');
    await DigitalApi.submitReport({ targetType: 'problem', targetId: 'app', reason: issue });
    setIssue('');
    Alert.alert('تم الإرسال', 'وصل بلاغك إلى لوحة الإدارة.');
  }

  async function checkUpdates() {
    const res = await checkAndFetchOtaUpdate();
    if (res.downloaded) {
      Alert.alert('تحديث جديد متاح', 'هل تريد إعادة التشغيل الآن لتطبيق التحديث؟', [
        { text: 'لاحقاً', style: 'cancel' },
        { text: 'إعادة التشغيل', onPress: () => applyOtaUpdateNow() }
      ]);
    } else {
      Alert.alert('التطبيق محدث', `الإصدار الحالي متوافق (${res.runtimeVersion} / ${res.channel}).`);
    }
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Text style={{ color: theme.colors.text, fontWeight: '800', fontSize: 16 }}>ديجيتال (Digital)</Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
          الإصدار: {remoteConfig?.appVersion || '1.0.0'} · Runtime: {remoteConfig?.runtimeVersion || '1.0.0'}
        </Text>
      </View>
      <PrimaryButton label="التحقق من تحديثات OTA" variant="secondary" onPress={checkUpdates} />
      <AppInput label="الإبلاغ عن مشكلة" value={issue} onChangeText={setIssue} multiline />
      <PrimaryButton label="إرسال البلاغ" onPress={report} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, gap: 14 },
  card: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 6 }
});
