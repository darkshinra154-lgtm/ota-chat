import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { useDigitalTheme } from '@/components/UI';

export default function SecuritySettingsScreen() {
  const theme = useDigitalTheme();
  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <ShieldCheck size={32} color={theme.colors.primary} />
        <Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: '800' }}>الأمان ومفاتيح التشفير</Text>
        <Text style={{ color: theme.colors.textSecondary, lineHeight: 22 }}>
          تُحفظ مفاتيح الأجهزة الخاصة داخل SecureStore على جهازك ولا تُرسل للخادم. الخادم يخزن فقط المفاتيح العامة للأجهزة لتبادل الجلسات، ولا يمنح المالك صلاحية قراءة الرسائل الخاصة. راجع docs/SECURITY.md لمتطلبات التدقيق الأمني الكامل قبل إطلاق التشفير التام.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, gap: 14 },
  card: { padding: 18, borderRadius: 16, borderWidth: 1, gap: 10 }
});
