import React, { useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { DigitalApi } from '@/services/api';
import { AppInput, PrimaryButton, useDigitalTheme } from '@/components/UI';

export default function ChannelDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useDigitalTheme();
  const [posts, setPosts] = useState<any[]>([]);
  const [newPost, setNewPost] = useState('');

  const load = () => id && DigitalApi.listChannelPosts(id).then(setPosts).catch(() => {});
  useEffect(() => {
    load();
  }, [id]);

  async function publish() {
    if (!id || !newPost.trim()) return;
    try {
      await DigitalApi.createChannelPost(id, { body: newPost });
      setNewPost('');
      load();
    } catch (err: any) {
      Alert.alert('خطأ', err?.message || 'النشر للمشرفين فقط.');
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, padding: 14, gap: 12 }}>
      <FlatList
        data={posts}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ gap: 10 }}
        renderItem={({ item }) => (
          <View style={[styles.postCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={{ color: theme.colors.text, fontSize: 15 }}>{item.body}</Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11, marginTop: 6 }}>
              {new Date(item.createdAt).toLocaleString()}
            </Text>
          </View>
        )}
      />
      <AppInput placeholder="منشور جديد (للمشرفين فقط)..." value={newPost} onChangeText={setNewPost} />
      <PrimaryButton label="نشر" onPress={publish} />
    </View>
  );
}

const styles = StyleSheet.create({
  postCard: { padding: 14, borderRadius: 14, borderWidth: 1 }
});
