import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppStore } from '@/stores/appStore';
import { DigitalApi } from '@/services/api';
import { useDigitalTheme } from '@/components/UI';

const ACCENTS = ['#0F766E', '#4F46E5', '#0284C7', '#BE123C', '#D97706'];

export default function AppearanceSettingsScreen() {
  const theme = useDigitalTheme();
  const themeMode = useAppStore((s) => s.themeMode);
  const languagePref = useAppStore((s) => s.languagePref);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const setLanguagePref = useAppStore((s) => s.setLanguagePref);
  const setAccentColor = useAppStore((s) => s.setAccentColor);

  const pickTheme = (mode: 'system' | 'light' | 'dark') => {
    setThemeMode(mode);
    DigitalApi.updateSettings({ theme: mode }).catch(() => {});
  };

  const pickLanguage = (lang: 'system' | 'ar' | 'en') => {
    setLanguagePref(lang);
    DigitalApi.updateSettings({ language: lang }).catch(() => {});
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 16 }}>السمة</Text>
      <View style={styles.row}>
        {([['system', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']] as const).map(([m, label]) => (
          <Pressable
            key={m}
            onPress={() => pickTheme(m)}
            style={[styles.chip, { backgroundColor: themeMode === m ? theme.colors.primary : theme.colors.surfaceAlt }]}
          >
            <Text style={{ color: themeMode === m ? '#fff' : theme.colors.text, fontWeight: '700' }}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 16 }}>اللغة واتجاه الواجهة</Text>
      <View style={styles.row}>
        {([['system', 'حسب الجهاز'], ['ar', 'العربية (RTL)'], ['en', 'English (LTR)']] as const).map(([l, label]) => (
          <Pressable
            key={l}
            onPress={() => pickLanguage(l)}
            style={[styles.chip, { backgroundColor: languagePref === l ? theme.colors.primary : theme.colors.surfaceAlt }]}
          >
            <Text style={{ color: languagePref === l ? '#fff' : theme.colors.text, fontWeight: '700' }}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 16 }}>اللون المميز</Text>
      <View style={styles.row}>
        {ACCENTS.map((c) => (
          <Pressable
            key={c}
            onPress={() => {
              setAccentColor(c);
              DigitalApi.updateSettings({ accentColor: c }).catch(() => {});
            }}
            style={[styles.swatch, { backgroundColor: c }]}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, gap: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14 },
  swatch: { width: 38, height: 38, borderRadius: 19 }
});
