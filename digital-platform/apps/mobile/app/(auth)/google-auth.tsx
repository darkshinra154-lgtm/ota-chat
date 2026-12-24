import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { Globe } from 'lucide-react-native';
import { MOBILE_ENV } from '@/config/env';
import { FirebaseAuthService } from '@/services/firebase';
import { DigitalApi } from '@/services/api';
import { useAppStore } from '@/stores/appStore';
import { PrimaryButton, useDigitalTheme, useStrings } from '@/components/UI';

WebBrowser.maybeCompleteAuthSession();

export default function GoogleAuthScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const setSession = useAppStore((s) => s.setSession);
  const [loading, setLoading] = useState(false);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: MOBILE_ENV.googleWebClientId || 'CONFIGURE_GOOGLE_WEB_CLIENT_ID',
    androidClientId: MOBILE_ENV.googleAndroidClientId || 'CONFIGURE_GOOGLE_ANDROID_CLIENT_ID'
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.params?.id_token;
      if (!idToken) return;
      setLoading(true);
      FirebaseAuthService.loginWithGoogleIdToken(idToken)
        .then(async () => {
          const { user, settings } = await DigitalApi.getMe();
          setSession(user, settings);
          if (!user.username) router.replace('/(auth)/profile-setup');
          else router.replace('/(tabs)');
        })
        .catch((err) => Alert.alert('فشل مصادقة Google', err?.message || 'حدث خطأ'))
        .finally(() => setLoading(false));
    }
  }, [response]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.circle, { backgroundColor: theme.colors.primarySoft }]}>
        <Globe size={44} color={theme.colors.primary} />
      </View>
      <Text style={{ color: theme.colors.text, fontSize: 22, fontWeight: '800', textAlign: 'center' }}>
        {t.auth.google}
      </Text>
      <Text style={{ color: theme.colors.textSecondary, fontSize: 13, textAlign: 'center' }}>
        يتم التحقق عبر Firebase Authentication ثم يرسل التوكن لخادم ديجيتال لتأكيد الهوية وإنشاء الحساب تلقائياً.
      </Text>
      <PrimaryButton
        label={t.auth.google}
        loading={loading || !request}
        onPress={() => {
          if (!MOBILE_ENV.googleWebClientId) {
            Alert.alert('إعداد مطلوب', 'أضف EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID في ملف .env كما في docs/FIREBASE_SETUP.md.');
            return;
          }
          promptAsync();
        }}
        style={{ width: '100%', marginTop: 12 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  circle: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' }
});
