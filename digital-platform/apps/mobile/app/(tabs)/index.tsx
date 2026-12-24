import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { Archive, MessageSquarePlus, Pin, Search, Settings, Sparkles, Users } from 'lucide-react-native';
import { DigitalApi } from '@/services/api';
import { useAppStore } from '@/stores/appStore';
import { Avatar, EmptyState, useDigitalTheme, useStrings } from '@/components/UI';

const FILTERS = ['all', 'unread', 'favorites', 'groups'] as const;

export default function ChatsHomeScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const conversations = useAppStore((s) => s.conversations);
  const setConversations = useAppStore((s) => s.setConversations);
  const user = useAppStore((s) => s.user);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      title: t.appName,
      headerRight: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 12 }}>
          <Pressable onPress={() => router.push('/search')} hitSlop={8}>
            <Search size={21} color={theme.colors.text} />
          </Pressable>
          <Pressable onPress={() => router.push('/groups/create')} hitSlop={8}>
            <Users size={21} color={theme.colors.text} />
          </Pressable>
          <Pressable onPress={() => router.push('/settings')} hitSlop={8}>
            <Settings size={21} color={theme.colors.text} />
          </Pressable>
          <Pressable onPress={() => router.push('/profile')} hitSlop={8}>
            <Avatar name={user?.displayName || 'D'} size={28} />
          </Pressable>
        </View>
      )
    });
  }, [navigation, theme, t.appName, user]);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const list = await DigitalApi.listConversations(filter);
      setConversations(list);
    } finally {
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const active = filter === f;
          return (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.colors.primarySoft : theme.colors.surfaceAlt,
                  borderColor: active ? theme.colors.primary : 'transparent'
                }
              ]}
            >
              <Text style={{ color: active ? theme.colors.primary : theme.colors.textSecondary, fontWeight: '700', fontSize: 12 }}>
                {t.filters[f]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => router.push('/chats/archived')}
        style={[styles.archiveRow, { borderBottomColor: theme.colors.border }]}
      >
        <Archive size={18} color={theme.colors.textSecondary} />
        <Text style={{ color: theme.colors.text, fontWeight: '600', fontSize: 14 }}>{t.chat.archived}</Text>
      </Pressable>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={theme.colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            icon={<MessageSquarePlus size={44} color={theme.colors.textMuted} />}
            title={t.chat.empty}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/chats/[id]', params: { id: item.id, title: item.title, type: item.type } })}
            style={[styles.chatRow, { borderBottomColor: theme.colors.border }]}
          >
            <Avatar name={item.title} isAi={item.type === 'ai'} />
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 15 }} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  {item.updatedAt ? new Date(item.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                </Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 13, flex: 1 }} numberOfLines={1}>
                  {item.draftText ? `مسودة: ${item.draftText}` : item.lastMessage?.body || ''}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {item.isPinned ? <Pin size={14} color={theme.colors.textMuted} /> : null}
                  {item.unreadCount > 0 ? (
                    <View style={[styles.badge, { backgroundColor: theme.colors.unreadBadge }]}>
                      <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{item.unreadCount}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
          </Pressable>
        )}
      />

      <View style={styles.fabStack}>
        <Pressable
          onPress={() => router.push('/ai')}
          style={[styles.aiFab, { backgroundColor: theme.colors.aiAccent }]}
        >
          <Sparkles size={22} color="#FFFFFF" />
        </Pressable>
        <Pressable
          onPress={() => router.push('/chats/new')}
          style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        >
          <MessageSquarePlus size={24} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  archiveRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  chatRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  fabStack: { position: 'absolute', bottom: 20, end: 18, gap: 12, alignItems: 'center' },
  aiFab: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  fab: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', elevation: 5 }
});
