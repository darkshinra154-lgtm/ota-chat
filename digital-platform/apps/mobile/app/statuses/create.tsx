import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppInput, PrimaryButton, useDigitalTheme } from '@/components/UI';
import { DigitalApi } from '@/services/api';

const BG_COLORS = ['#0F766E', '#4F46E5', '#BE123C', '#0369A1', '#1E293B'];

export default function CreateStatusScreen() {
  const router = useRouter();
  const theme = useDigitalTheme();
  const [text, setText] = useState('');
  const [bg, setBg] = useState(BG_COLORS[0]);

  async function publish() {
    if (!text.trim()) return Alert.alert('تنبيه', 'اكتب نص الحالة.');
    await DigitalApi.createStatus({ type: 'text', body: text, backgroundColor: bg });
    router.back();
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.preview, { backgroundColor: bg }]}>
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800', textAlign: 'center' }}>
          {text || 'معاينة حالتك'}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
        {BG_COLORS.map((c) => (
          <Pressable
            key={c}
            onPress={() => setBg(c)}
            style={[styles.dot, { backgroundColor: c, borderWidth: bg === c ? 3 : 0, borderColor: '#fff' }]}
          />
        ))}
      </View>
      <AppInput label="نص الحالة" value={text} onChangeText={setText} multiline />
      <PrimaryButton label="نشر الحالة (تنتهي بعد 24 ساعة)" onPress={publish} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, gap: 16 },
  preview: { height: 260, borderRadius: 24, alignItems: 'center', justifyContent: 'center', padding: 24 },
  dot: { width: 34, height: 34, borderRadius: 17 }
});
