import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAudioRecorder, RecordingPresets, AudioModule } from 'expo-audio';
import { Mic, Pause, Play, Send, Trash2 } from 'lucide-react-native';
import { useDigitalTheme } from '@/components/UI';

export function VoiceRecorder({ onRecorded }: { onRecorded: (uri: string, durationSec: number) => void }) {
  const theme = useDigitalTheme();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);

  async function startRecording() {
    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) return;
    await recorder.prepareToRecordAsync();
    recorder.record();
    setRecording(true);
    setPaused(false);
  }

  async function togglePause() {
    if (paused) {
      recorder.record();
      setPaused(false);
    } else {
      recorder.pause();
      setPaused(true);
    }
  }

  async function discard() {
    await recorder.stop();
    setRecording(false);
    setPaused(false);
  }

  async function finishAndSend() {
    await recorder.stop();
    const uri = recorder.uri;
    setRecording(false);
    setPaused(false);
    if (uri) onRecorded(uri, 0);
  }

  if (!recording) {
    return (
      <Pressable onPress={startRecording} style={[styles.micBtn, { backgroundColor: theme.colors.surfaceAlt }]}>
        <Mic size={20} color={theme.colors.primary} />
      </Pressable>
    );
  }

  return (
    <View style={[styles.activeRow, { backgroundColor: theme.colors.primarySoft }]}>
      <Pressable onPress={discard} hitSlop={8}>
        <Trash2 size={18} color={theme.colors.danger} />
      </Pressable>
      <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 13 }}>
        {paused ? 'موقوف مؤقتاً' : 'جارٍ التسجيل...'}
      </Text>
      <Pressable onPress={togglePause} hitSlop={8}>
        {paused ? <Play size={18} color={theme.colors.primary} /> : <Pause size={18} color={theme.colors.primary} />}
      </Pressable>
      <Pressable onPress={finishAndSend} style={[styles.sendBtn, { backgroundColor: theme.colors.primary }]}>
        <Send size={16} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  micBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  activeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, height: 44, borderRadius: 22 },
  sendBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }
});
