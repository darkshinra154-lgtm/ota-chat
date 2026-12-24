import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { DigitalApi } from '@/services/api';
import { AppInput, Avatar, useDigitalTheme } from '@/components/UI';

export default function ChannelsDirectoryScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const [search, setSearch] = useState('');
  const [channels, setChannels] = useState<any[]>([]);

  useEffect(() => {
    DigitalApi.listChannels(search).then(setChannels).catch(() => {});
  }, [search]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, padding: 14, gap: 12 }}>
      <AppInput placeholder="ابحث عن قناة..." value={search} onChangeText={setSearch} />
      <FlatList
        data={channels}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ gap: 10 }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/channels/[id]', params: { id: item.id } })}
            style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
          >
            <Avatar name={item.name} size={46} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ color: theme.colors.text, fontWeight: '700' }}>{item.name}</Text>
                {item.isVerified ? <CheckCircle2 size={14} color={theme.colors.primary} /> : null}
              </View>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                @{item.handle} · {item.followerCount} متابع
              </Text>
            </View>
            <Pressable
              onPress={() =>
                DigitalApi.toggleFollowChannel(item.id).then((res) =>
                  setChannels((prev) =>
                    prev.map((c) => (c.id === item.id ? { ...c, isFollowing: res.isFollowing, followerCount: res.followerCount } : c))
                  )
                )
              }
              style={[styles.followBtn, { backgroundColor: item.isFollowing ? theme.colors.surfaceAlt : theme.colors.primary }]}
            >
              <Text style={{ color: item.isFollowing ? theme.colors.text : '#fff', fontWeight: '700', fontSize: 12 }}>
                {item.isFollowing ? 'متابَع' : 'متابعة'}
              </Text>
            </Pressable>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1 },
  followBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 }
});
