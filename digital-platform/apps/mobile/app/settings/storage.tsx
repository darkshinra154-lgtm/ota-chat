import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppStore } from '@/stores/appStore';
import { useDigitalTheme } from '@/components/UI';

export default function StorageManagementScreen() {
  const theme = useDigitalTheme();
  const pendingCount = useAppStore((s) => s.pendingMessages.length);
  const convCount = useAppStore((s) => s.conversations.length);

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 16 }}>ملخص التخزين المحلي</Text>
        <Text style={{ color: theme.colors.textSecondary }}>المحادثات المخزنة مؤقتاً: {convCount}</Text>
        <Text style={{ color: theme.colors.textSecondary }}>الرسائل المعلقة دون اتصال: {pendingCount}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18 },
  card: { padding: 18, borderRadius: 16, borderWidth: 1, gap: 8 }
});
