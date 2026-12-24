import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PrimaryButton, useDigitalTheme } from '@/components/UI';

export default function ChatSettingsScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 16 }}>النسخ الاحتياطي والمزامنة</Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
          تُزامن محادثاتك تلقائياً مع الخادم وتُخزَّن المسودات والرسائل المعلقة محلياً عند انقطاع الإنترنت.
        </Text>
      </View>
      <PrimaryButton label="عرض المحادثات المؤرشفة" variant="secondary" onPress={() => router.push('/chats/archived')} />
      <PrimaryButton label="إدارة التخزين" variant="secondary" onPress={() => router.push('/settings/storage')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, gap: 14 },
  card: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 6 }
});
