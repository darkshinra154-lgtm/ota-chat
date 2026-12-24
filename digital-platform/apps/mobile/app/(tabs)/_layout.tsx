import React from 'react';
import { Tabs } from 'expo-router';
import { MessageSquare, CircleDashed, Users, Phone } from 'lucide-react-native';
import { useDigitalTheme, useStrings } from '@/components/UI';

export default function TabsLayout() {
  const theme = useDigitalTheme();
  const { t } = useStrings();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.text,
        headerShadowVisible: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6
        }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.tabs.chats,
          tabBarIcon: ({ color, size }) => <MessageSquare color={color} size={size} />
        }}
      />
      <Tabs.Screen
        name="updates"
        options={{
          title: t.tabs.updates,
          tabBarIcon: ({ color, size }) => <CircleDashed color={color} size={size} />
        }}
      />
      <Tabs.Screen
        name="communities"
        options={{
          title: t.tabs.communities,
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />
        }}
      />
      <Tabs.Screen
        name="calls"
        options={{
          title: t.tabs.calls,
          tabBarIcon: ({ color, size }) => <Phone color={color} size={size} />
        }}
      />
    </Tabs>
  );
}
