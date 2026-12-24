import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { DigitalApi } from '@/services/api';
import { Avatar, PrimaryButton, useDigitalTheme } from '@/components/UI';

export default function GroupInfoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useDigitalTheme();
  const [group, setGroup] = useState<any>(null);

  const load = () => id && DigitalApi.getGroup(id).then(setGroup).catch(() => {});
  useEffect(() => {
    load();
  }, [id]);

  if (!group) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.background }}>
        <Text style={{ color: theme.colors.textMuted }}>جارٍ تحميل بيانات المجموعة...</Text>
      </View>
    );
  }

  const perms = group.permissions || {};
  const togglePerm = async (key: string, val: boolean) => {
    try {
      await DigitalApi.updateGroupPermissions(group.id, { [key]: val });
      load();
    } catch (err: any) {
      Alert.alert('صلاحية مطلوبة', err?.message || 'للمشرفين فقط.');
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Avatar name={group.name} size={76} />
        <Text style={{ color: theme.colors.text, fontSize: 22, fontWeight: '800' }}>{group.name}</Text>
        <Text style={{ color: theme.colors.textSecondary }}>{group.description || 'بدون وصف'}</Text>
      </View>

      <PrimaryButton
        label="إنشاء رابط دعوة جديد"
        variant="secondary"
        onPress={async () => {
          const inv = await DigitalApi.createGroupInvite(group.id);
          Alert.alert('رابط الدعوة', inv.qrPayload);
        }}
      />

      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 15 }}>الصلاحيات (مطبقة على الخادم)</Text>
        {[
          ['onlyAdminsSendMessages', 'إرسال الرسائل للمشرفين فقط'],
          ['onlyAdminsSendMedia', 'إرسال الوسائط للمشرفين فقط'],
          ['onlyAdminsPinMessages', 'تثبيت الرسائل للمشرفين فقط'],
          ['allowAiMentions', 'السماح باستخدام @AI داخل المجموعة']
        ].map(([k, label]) => (
          <View key={k} style={styles.switchRow}>
            <Text style={{ color: theme.colors.text, flex: 1 }}>{label}</Text>
            <Switch value={Boolean(perms[k])} onValueChange={(v) => togglePerm(k, v)} />
          </View>
        ))}
      </View>

      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 15 }}>
          الأعضاء ({(group.members || []).length})
        </Text>
        {(group.members || []).map((m: any) => (
          <View key={m.userId} style={styles.memberRow}>
            <Text style={{ color: theme.colors.text }}>{m.userId}</Text>
            <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700' }}>{m.role}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, gap: 16 },
  card: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 12 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  memberRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }
});
