import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { DigitalApi } from '@/services/api';
import { AppInput, Avatar, PrimaryButton, useDigitalTheme } from '@/components/UI';

export default function CommunityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useDigitalTheme();
  const [community, setCommunity] = useState<any>(null);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    DigitalApi.listCommunities().then((all) => {
      const found = all.find((c) => c.id === id);
      setCommunity(found || null);
      setAnnouncement(found?.announcementText || '');
    });
  }, [id]);

  if (!community) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.background }}>
        <Text style={{ color: theme.colors.textMuted }}>جارٍ تحميل المجتمع...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Avatar name={community.name} size={76} />
        <Text style={{ color: theme.colors.text, fontSize: 22, fontWeight: '800' }}>{community.name}</Text>
        <Text style={{ color: theme.colors.textSecondary }}>{community.description}</Text>
      </View>
      <AppInput label="الإعلان الرئيسي" value={announcement} onChangeText={setAnnouncement} multiline />
      <PrimaryButton
        label="تحديث الإعلان"
        onPress={() => DigitalApi.updateCommunityAnnouncement(community.id, announcement).then(() => Alert.alert('تم', 'تم نشر الإعلان.'))}
      />
      <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 16 }}>
        المجموعات المرتبطة ({(community.groupIds || []).length})
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({ container: { padding: 18, gap: 14 } });
