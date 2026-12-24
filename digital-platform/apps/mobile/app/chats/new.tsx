import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles, Users } from 'lucide-react-native';
import { DigitalApi } from '@/services/api';
import { AppInput, Avatar, useDigitalTheme } from '@/components/UI';

export default function NewChatScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);

  useEffect(() => {
    DigitalApi.searchUsers(query).then(setResults).catch(() => {});
  }, [query]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, padding: 14, gap: 12 }}>
      <AppInput placeholder="ابحث بالاسم أو @username" value={query} onChangeText={setQuery} />

      <Pressable
        onPress={() => router.push('/groups/create')}
        style={[styles.actionRow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
      >
        <Users size={20} color={theme.colors.primary} />
        <Text style={{ color: theme.colors.text, fontWeight: '700' }}>إنشاء مجموعة جديدة</Text>
      </Pressable>

      <Pressable
        onPress={() => router.push('/ai')}
        style={[styles.actionRow, { backgroundColor: theme.colors.aiSoft, borderColor: theme.colors.aiAccent }]}
      >
        <Sparkles size={20} color={theme.colors.aiAccent} />
        <Text style={{ color: theme.colors.aiAccent, fontWeight: '700' }}>بدء محادثة مع مساعد ديجيتال الذكي</Text>
      </Pressable>

      <FlatList
        data={results}
        keyExtractor={(u) => u.userId}
        renderItem={({ item }) => (
          <Pressable
            onPress={async () => {
              const conv = await DigitalApi.createDirectConversation(item.userId);
              router.replace({ pathname: '/chats/[id]', params: { id: conv.id, title: item.displayName, type: 'direct' } });
            }}
            style={[styles.userRow, { borderBottomColor: theme.colors.border }]}
          >
            <Avatar name={item.displayName} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.colors.text, fontWeight: '700' }}>{item.displayName}</Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>@{item.username}</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth }
});
