import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Link2, Phone, Video } from 'lucide-react-native';
import { DigitalApi } from '@/services/api';
import { MOBILE_ENV } from '@/config/env';
import { EmptyState, PrimaryButton, useDigitalTheme } from '@/components/UI';

export default function CallsScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const [calls, setCalls] = useState<any[]>([]);

  useEffect(() => {
    DigitalApi.listCalls().then(setCalls).catch(() => {});
  }, []);

  async function handleCreateLink() {
    try {
      const link = await DigitalApi.createCallLink({ kind: 'video', requiresApproval: true });
      Alert.alert('تم إنشاء رابط المكالمة', `${MOBILE_ENV.webUrl}/call/${link.code}`);
    } catch (err: any) {
      Alert.alert('خطأ', err?.message || 'تعذر إنشاء الرابط.');
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, padding: 16, gap: 12 }}>
      <PrimaryButton
        label="إنشاء رابط مكالمة للضيوف"
        icon={<Link2 size={18} color="#fff" />}
        onPress={handleCreateLink}
      />
      <FlatList
        data={calls}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ gap: 10 }}
        ListEmptyComponent={
          <EmptyState
            icon={<Phone size={40} color={theme.colors.textMuted} />}
            title="لا توجد مكالمات مسجلة"
            subtitle="المكالمات الصوتية والمرئية تعمل مباشرة عبر WebRTC P2P وإشارات Socket.IO."
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/calls/[id]', params: { id: item.id, kind: item.kind } })}
            style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
          >
            {item.kind === 'video' ? <Video size={20} color={theme.colors.primary} /> : <Phone size={20} color={theme.colors.primary} />}
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.colors.text, fontWeight: '700' }}>
                {item.kind === 'video' ? 'مكالمة فيديو' : 'مكالمة صوتية'} · {item.status}
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                {new Date(item.startedAt).toLocaleString()}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1 }
});
