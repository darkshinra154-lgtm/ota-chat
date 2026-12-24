import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Users, Plus } from 'lucide-react-native';
import { DigitalApi } from '@/services/api';
import { Avatar, EmptyState, PrimaryButton, useDigitalTheme } from '@/components/UI';

export default function CommunitiesScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const [communities, setCommunities] = useState<any[]>([]);

  useEffect(() => {
    DigitalApi.listCommunities().then(setCommunities).catch(() => {});
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, padding: 16, gap: 12 }}>
      <PrimaryButton
        label="إنشاء مجتمع جديد"
        icon={<Plus size={18} color="#fff" />}
        onPress={() => router.push('/communities/create')}
      />
      <FlatList
        data={communities}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ gap: 10 }}
        ListEmptyComponent={
          <EmptyState
            icon={<Users size={42} color={theme.colors.textMuted} />}
            title="لا توجد مجتمعات بعد"
            subtitle="اجمع مجموعاتك الفرعية وإعلاناتك تحت مجتمع واحد."
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/communities/[id]', params: { id: item.id } })}
            style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
          >
            <Avatar name={item.name} size={46} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 15 }}>{item.name}</Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                {(item.groupIds || []).length} مجموعات فرعية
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
