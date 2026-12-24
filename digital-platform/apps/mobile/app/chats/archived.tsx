import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Archive } from 'lucide-react-native';
import { DigitalApi } from '@/services/api';
import { Avatar, EmptyState, useDigitalTheme } from '@/components/UI';

export default function ArchivedChatsScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    DigitalApi.listConversations('archived').then(setItems).catch(() => {});
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        ListEmptyComponent={<EmptyState icon={<Archive size={40} color={theme.colors.textMuted} />} title="لا توجد محادثات مؤرشفة" />}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/chats/[id]', params: { id: item.id, title: item.title, type: item.type } })}
            style={[styles.row, { borderBottomColor: theme.colors.border }]}
          >
            <Avatar name={item.title} />
            <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 15 }}>{item.title}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: StyleSheet.hairlineWidth }
});
