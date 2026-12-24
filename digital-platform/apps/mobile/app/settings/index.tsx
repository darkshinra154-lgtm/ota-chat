import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, ChevronLeft, HardDrive, HelpCircle, KeyRound, Laptop, Lock, MessageSquare, Palette, Shield, User } from 'lucide-react-native';
import { Avatar, useDigitalTheme, useStrings } from '@/components/UI';
import { useAppStore } from '@/stores/appStore';

export default function SettingsIndexScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const user = useAppStore((s) => s.user);

  const items = [
    { icon: User, label: t.settings.account, route: '/settings/account' },
    { icon: Lock, label: t.settings.privacy, route: '/settings/privacy' },
    { icon: Shield, label: t.settings.security, route: '/settings/security' },
    { icon: Bell, label: t.settings.notifications, route: '/settings/notifications' },
    { icon: MessageSquare, label: t.settings.chats, route: '/settings/chats' },
    { icon: Palette, label: t.settings.appearance, route: '/settings/appearance' },
    { icon: HardDrive, label: t.settings.storage, route: '/settings/storage' },
    { icon: Laptop, label: t.settings.linkedDevices, route: '/settings/linked-devices' },
    { icon: HelpCircle, label: t.settings.help, route: '/settings/help' }
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Pressable
        onPress={() => router.push('/profile')}
        style={[styles.profileCard, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}
      >
        <Avatar name={user?.displayName || 'D'} size={58} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: '800' }}>{user?.displayName || 'مستخدم ديجيتال'}</Text>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>{user?.email || ''}</Text>
        </View>
        <KeyRound size={18} color={theme.colors.primary} />
      </Pressable>

      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Pressable
            key={item.route}
            onPress={() => router.push(item.route as any)}
            style={[styles.row, { borderBottomColor: theme.colors.border }]}
          >
            <Icon size={20} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: '600', flex: 1 }}>{item.label}</Text>
            <ChevronLeft size={18} color={theme.colors.textMuted} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth }
});
