import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { registerGlobals } from '@livekit/react-native';
import { useAppBootstrap } from '@/hooks/useAppBootstrap';
import { useDigitalTheme, OtaUpdateBanner } from '@/components/UI';

// Required before any LiveKit / WebRTC room usage
try {
  registerGlobals();
} catch {
  // Ignored during web/SSR bundling
}

const queryClient = new QueryClient();

function RootNavigator() {
  useAppBootstrap();
  const theme = useDigitalTheme();

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <OtaUpdateBanner />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.colors.background }
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="chats/[id]" options={{ title: '' }} />
        <Stack.Screen name="chats/new" options={{ title: 'محادثة جديدة' }} />
        <Stack.Screen name="chats/archived" options={{ title: 'المؤرشفة' }} />
        <Stack.Screen name="groups/create" options={{ title: 'إنشاء مجموعة' }} />
        <Stack.Screen name="groups/[id]" options={{ title: 'معلومات المجموعة' }} />
        <Stack.Screen name="contacts/[id]" options={{ title: 'معلومات جهة الاتصال' }} />
        <Stack.Screen name="communities/create" options={{ title: 'إنشاء مجتمع' }} />
        <Stack.Screen name="communities/[id]" options={{ title: 'تفاصيل المجتمع' }} />
        <Stack.Screen name="channels/index" options={{ title: 'القنوات' }} />
        <Stack.Screen name="channels/create" options={{ title: 'إنشاء قناة' }} />
        <Stack.Screen name="channels/[id]" options={{ title: 'القناة' }} />
        <Stack.Screen name="statuses/create" options={{ title: 'حالة جديدة' }} />
        <Stack.Screen name="statuses/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="calls/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="ai/index" options={{ title: 'مساعد ديجيتال الذكي' }} />
        <Stack.Screen name="search" options={{ title: 'بحث' }} />
        <Stack.Screen name="media-viewer" options={{ headerShown: false }} />
        <Stack.Screen name="profile/index" options={{ title: 'الملف الشخصي' }} />
        <Stack.Screen name="settings/index" options={{ title: 'الإعدادات' }} />
        <Stack.Screen name="settings/account" options={{ title: 'الحساب' }} />
        <Stack.Screen name="settings/privacy" options={{ title: 'الخصوصية' }} />
        <Stack.Screen name="settings/security" options={{ title: 'الأمان والتشفير' }} />
        <Stack.Screen name="settings/notifications" options={{ title: 'الإشعارات' }} />
        <Stack.Screen name="settings/chats" options={{ title: 'إعدادات المحادثات' }} />
        <Stack.Screen name="settings/appearance" options={{ title: 'المظهر واللغة' }} />
        <Stack.Screen name="settings/storage" options={{ title: 'إدارة التخزين' }} />
        <Stack.Screen name="settings/linked-devices" options={{ title: 'الأجهزة المرتبطة' }} />
        <Stack.Screen name="settings/help" options={{ title: 'المساعدة والدعم' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <RootNavigator />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
