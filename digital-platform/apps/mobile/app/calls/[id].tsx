import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CameraOff, Hand, Mic, MicOff, PhoneOff, SwitchCamera, Volume2 } from 'lucide-react-native';
import { DigitalApi } from '@/services/api';

export default function CallScreen() {
  const { id, kind } = useLocalSearchParams<{ id: string; kind?: string }>();
  const router = useRouter();
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [videoOff, setVideoOff] = useState(kind !== 'video');

  async function hangUp() {
    if (id) await DigitalApi.endCall(id).catch(() => {});
    router.back();
  }

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        <Text style={styles.label}>{kind === 'video' ? 'مكالمة فيديو — LiveKit WebRTC' : 'مكالمة صوتية — LiveKit WebRTC'}</Text>
        <Text style={styles.sub}>رقم الجلسة: {id}</Text>
        <Text style={styles.hint}>
          يتطلب الاتصال الصوتي/المرئي الفعلي ضبط LIVEKIT_URL وLIVEKIT_API_KEY وLIVEKIT_API_SECRET على الخادم.
        </Text>
      </View>

      <View style={styles.controls}>
        <Pressable onPress={() => setMuted((m) => !m)} style={[styles.ctrl, muted && styles.ctrlActive]}>
          {muted ? <MicOff color="#fff" size={22} /> : <Mic color="#fff" size={22} />}
        </Pressable>
        <Pressable onPress={() => setSpeaker((s) => !s)} style={[styles.ctrl, speaker && styles.ctrlActive]}>
          <Volume2 color="#fff" size={22} />
        </Pressable>
        <Pressable onPress={() => setVideoOff((v) => !v)} style={[styles.ctrl, videoOff && styles.ctrlActive]}>
          <CameraOff color="#fff" size={22} />
        </Pressable>
        <Pressable onPress={() => {}} style={styles.ctrl}>
          <SwitchCamera color="#fff" size={22} />
        </Pressable>
        <Pressable onPress={() => {}} style={styles.ctrl}>
          <Hand color="#fff" size={22} />
        </Pressable>
        <Pressable onPress={hangUp} style={[styles.ctrl, { backgroundColor: '#DC2626' }]}>
          <PhoneOff color="#fff" size={22} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1220', justifyContent: 'space-between', padding: 24, paddingVertical: 64 },
  center: { alignItems: 'center', gap: 12, marginTop: 80 },
  label: { color: '#fff', fontSize: 22, fontWeight: '800', textAlign: 'center' },
  sub: { color: '#94A3B8', fontSize: 13 },
  hint: { color: '#CBD5E1', fontSize: 12, textAlign: 'center', marginTop: 18, lineHeight: 20 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14 },
  ctrl: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  ctrlActive: { backgroundColor: '#0F766E' }
});
