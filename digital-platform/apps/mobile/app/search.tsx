import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DigitalApi } from '@/services/api';
import { AppInput, Avatar, useDigitalTheme } from '@/components/UI';

export default function SearchScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const [q, setQ] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);

  useEffect(() => {
    DigitalApi.searchUsers(q).then(setUsers).catch(() => {});
    DigitalApi.listChannels(q).then(setChannels).catch(() => {});
  }, [q]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, padding: 14, gap: 12 }}>
      <AppInput placeholder="ابحث عن مستخدمين أو قنوات..." value={q} onChangeText={setQ} autoFocus />
      <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>المستخدمون</Text>
      <FlatList
        data={users}
        keyExtractor={(u) => u.userId}
        style={{ maxHeight: 260 }}
        renderItem={({ item }) => (
          <Pressable
            onPress={async () => {
              const c = await DigitalApi.createDirectConversation(item.userId);
              router.replace({ pathname: '/chats/[id]', params: { id: c.id, title: item.displayName, type: 'direct' } });
            }}
            style={[styles.row, { borderBottomColor: theme.colors.border }]}
          >
            <Avatar name={item.displayName} size={38} />
            <Text style={{ color: theme.colors.text, fontWeight: '600' }}>{item.displayName} (@{item.username})</Text>
          </Pressable>
        )}
      />
      <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>القنوات</Text>
      <FlatList
        data={channels}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/channels/[id]', params: { id: item.id } })}
            style={[styles.row, { borderBottomColor: theme.colors.border }]}
          >
            <Avatar name={item.name} size={38} />
            <Text style={{ color: theme.colors.text, fontWeight: '600' }}>{item.name}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth }
});
