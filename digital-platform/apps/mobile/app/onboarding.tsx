import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldCheck, Sparkles, RefreshCw } from 'lucide-react-native';
import { PrimaryButton, useDigitalTheme, useStrings } from '@/components/UI';

export default function OnboardingScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const { t } = useStrings();

  const features = [
    { icon: ShieldCheck, title: 'بدون رقم هاتف أو SMS', desc: 'تسجيل آمن عبر Google أو البريد الإلكتروني مع خصوصية قوية.' },
    { icon: Sparkles, title: 'مساعد ذكي داخل مجموعاتك', desc: 'اذكر @AI في أي مجموعة أو دردش معه مباشرة لتلخيص وترجمة ومساعدة فورية.' },
    { icon: RefreshCw, title: 'تحديثات مستمرة تلقائياً', desc: 'تحسينات الواجهة والمزايا تصلك مباشرة دون إعادة تنزيل APK.' }
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={{ gap: 6, marginTop: 40 }}>
        <Text style={{ color: theme.colors.primary, fontSize: 32, fontWeight: '800', textAlign: 'center' }}>
          {t.appName}
        </Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 15, textAlign: 'center' }}>
          {t.tagline}
        </Text>
      </View>

      <View style={{ gap: 16, marginVertical: 24 }}>
        {features.map((f, idx) => {
          const Icon = f.icon;
          return (
            <View
              key={idx}
              style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            >
              <View style={[styles.iconBox, { backgroundColor: theme.colors.primarySoft }]}>
                <Icon color={theme.colors.primary} size={22} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 15 }}>{f.title}</Text>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>{f.desc}</Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={{ gap: 10 }}>
        <PrimaryButton label={t.auth.login} onPress={() => router.push('/(auth)/login')} />
        <PrimaryButton label={t.auth.register} variant="secondary" onPress={() => router.push('/(auth)/register')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', padding: 24, paddingBottom: 38 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, borderWidth: 1 },
  iconBox: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }
});
