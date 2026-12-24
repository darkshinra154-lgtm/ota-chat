import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, Megaphone, CheckCircle2 } from 'lucide-react-native';
import { DigitalApi } from '@/services/api';
import { Avatar, PrimaryButton, useDigitalTheme } from '@/components/UI';

export default function UpdatesScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const [statuses, setStatuses] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);

  useEffect(() => {
    DigitalApi.listStatuses().then(setStatuses).catch(() => {});
    DigitalApi.listChannels().then(setChannels).catch(() => {});
  }, []);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }} contentContainerStyle={{ padding: 16, gap: 18 }}>
      <View style={styles.sectionHeader}>
        <Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: '800' }}>الحالات</Text>
        <Pressable onPress={() => router.push('/statuses/create')} style={[styles.smallBtn, { backgroundColor: theme.colors.primarySoft }]}>
          <Plus size={16} color={theme.colors.primary} />
          <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 12 }}>إضافة حالة</Text>
        </Pressable>
      </View>

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={statuses}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ gap: 12 }}
        ListEmptyComponent={<Text style={{ color: theme.colors.textMuted }}>لا توجد حالات نشطة حالياً.</Text>}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/statuses/[id]', params: { id: item.id } })}
            style={styles.statusItem}
          >
            <View style={[styles.statusRing, { borderColor: theme.colors.primary }]}>
              <Avatar name={item.authorName || '?'} size={56} />
            </View>
            <Text style={{ color: theme.colors.text, fontSize: 12, fontWeight: '600' }} numberOfLines={1}>
              {item.authorName}
            </Text>
          </Pressable>
        )}
      />

      <View style={styles.sectionHeader}>
        <Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: '800' }}>القنوات</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={() => router.push('/channels')}>
            <Text style={{ color: theme.colors.primary, fontWeight: '700' }}>استكشاف</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/channels/create')}>
            <Text style={{ color: theme.colors.primary, fontWeight: '700' }}>إنشاء</Text>
          </Pressable>
        </View>
      </View>

      {channels.length === 0 ? (
        <PrimaryButton label="إنشاء أول قناة" variant="secondary" icon={<Megaphone size={16} color={theme.colors.primary} />} onPress={() => router.push('/channels/create')} />
      ) : (
        channels.map((ch) => (
          <Pressable
            key={ch.id}
            onPress={() => router.push({ pathname: '/channels/[id]', params: { id: ch.id } })}
            style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
          >
            <Avatar name={ch.name} size={44} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 15 }}>{ch.name}</Text>
                {ch.isVerified ? <CheckCircle2 size={15} color={theme.colors.primary} /> : null}
              </View>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>@{ch.handle} · {ch.followerCount} متابع</Text>
            </View>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  smallBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16 },
  statusItem: { alignItems: 'center', width: 70, gap: 6 },
  statusRing: { borderWidth: 2.5, padding: 2, borderRadius: 34 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1 }
});
