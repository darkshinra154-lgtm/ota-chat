import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MessageSquareText } from 'lucide-react-native';
import { useAppStore } from '@/stores/appStore';
import { useDigitalTheme, useStrings } from '@/components/UI';

export default function SplashScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const initialized = useAppStore((s) => s.initialized);
  const user = useAppStore((s) => s.user);
  const remoteConfig = useAppStore((s) => s.remoteConfig);

  useEffect(() => {
    if (!initialized) return;
    const timer = setTimeout(() => {
      if (user) {
        if (!user.emailVerified) {
          router.replace('/(auth)/verify-email');
        } else {
          router.replace('/(tabs)');
        }
      } else {
        router.replace('/onboarding');
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [initialized, user]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.primary }]}>
      <View style={styles.logoBox}>
        <MessageSquareText size={48} color="#FFFFFF" />
      </View>
      <Text style={styles.title}>{t.appName}</Text>
      <Text style={styles.subtitle}>{t.tagline}</Text>
      {remoteConfig?.maintenanceMode ? (
        <Text style={styles.maint}>{t.chat.maintenance}</Text>
      ) : (
        <ActivityIndicator color="#FFFFFF" style={{ marginTop: 28 }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  logoBox: {
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16
  },
  title: { fontSize: 34, fontWeight: '800', color: '#FFFFFF' },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.88)', marginTop: 6, textAlign: 'center' },
  maint: { marginTop: 20, color: '#FEF08A', fontWeight: '700', textAlign: 'center' }
});
