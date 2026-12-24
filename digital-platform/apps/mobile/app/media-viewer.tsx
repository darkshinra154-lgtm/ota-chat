import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { X } from 'lucide-react-native';

export default function MediaViewerScreen() {
  const { url, caption } = useLocalSearchParams<{ url?: string; caption?: string }>();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Pressable onPress={() => router.back()} style={styles.closeBtn}>
        <X color="#fff" size={26} />
      </Pressable>
      {url ? (
        <Image source={{ uri: url }} style={styles.media} contentFit="contain" />
      ) : (
        <Text style={{ color: '#94A3B8' }}>لا توجد وسائط للعرض</Text>
      )}
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  closeBtn: { position: 'absolute', top: 48, end: 20, zIndex: 10 },
  media: { width: '100%', height: '80%' },
  caption: { color: '#fff', position: 'absolute', bottom: 40, paddingHorizontal: 20, textAlign: 'center' }
});
