import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Avatar, PrimaryButton, useDigitalTheme } from '@/components/UI';
import { DigitalApi } from '@/services/api';

export default function ContactInfoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useDigitalTheme();

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <Avatar name="جهة اتصال" size={80} />
        <Text style={{ color: theme.colors.text, fontSize: 20, fontWeight: '800' }}>معلومات المحادثة</Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>ID: {id}</Text>
      </View>
      <PrimaryButton
        label="كتم الإشعارات"
        variant="secondary"
        onPress={() => id && DigitalApi.updateChatPrefs(id, { isMuted: true }).then(() => Alert.alert('تم', 'تم كتم المحادثة.'))}
      />
      <PrimaryButton
        label="قفل المحادثة"
        variant="secondary"
        onPress={() => id && DigitalApi.updateChatPrefs(id, { isLocked: true }).then(() => Alert.alert('تم', 'تم قفل المحادثة.'))}
      />
      <PrimaryButton
        label="مسح محتوى المحادثة"
        variant="danger"
        onPress={() => id && DigitalApi.clearChat(id).then(() => Alert.alert('تم', 'تم مسح المحادثة لك فقط.'))}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 14 }
});
