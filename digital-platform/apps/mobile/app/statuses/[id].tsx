import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Eye, X } from 'lucide-react-native';
import { DigitalApi } from '@/services/api';

export default function StatusViewerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [status, setStatus] = useState<any>(null);

  useEffect(() => {
    DigitalApi.listStatuses().then((list) => {
      const found = list.find((s) => s.id === id);
      if (found) {
        setStatus(found);
        DigitalApi.viewStatus(found.id).catch(() => {});
      }
    });
  }, [id]);

  return (
    <View style={[styles.container, { backgroundColor: status?.backgroundColor || '#0F766E' }]}>
      <View style={styles.progressTrack}>
        <View style={styles.progressFill} />
      </View>
      <View style={styles.header}>
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>{status?.authorName || 'حالة'}</Text>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <X color="#fff" size={26} />
        </Pressable>
      </View>
      <View style={styles.center}>
        <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center' }}>
          {status?.body || ''}
        </Text>
      </View>
      <View style={styles.footer}>
        <Eye color="#fff" size={18} />
        <Text style={{ color: '#fff', fontWeight: '600' }}>{status?.viewsCount || 0} مشاهدة</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 48, paddingHorizontal: 18, paddingBottom: 32, justifyContent: 'space-between' },
  progressTrack: { height: 3, backgroundColor: 'rgba(255,255,255,0.35)', borderRadius: 2 },
  progressFill: { height: 3, width: '70%', backgroundColor: '#fff', borderRadius: 2 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }
});
