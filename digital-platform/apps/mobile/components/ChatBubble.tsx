import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, CheckCheck, Clock, Pin, Star, Sparkles, Play, Pause, AlertCircle } from 'lucide-react-native';
import type { ChatMessage } from '@digital/shared';
import { useDigitalTheme } from '@/components/UI';

const SPEEDS = [1, 1.5, 2] as const;

export function ChatBubble({
  message,
  isMine,
  onLongPress,
  onReact
}: {
  message: ChatMessage;
  isMine: boolean;
  onLongPress?: () => void;
  onReact?: (emoji: string) => void;
}) {
  const theme = useDigitalTheme();
  const [speedIdx, setSpeedIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const isAi = Boolean(message.senderIsAi);
  const bg = isAi
    ? theme.colors.aiSoft
    : isMine
      ? theme.colors.outgoingBubble
      : theme.colors.incomingBubble;

  const renderTick = () => {
    if (!isMine) return null;
    if (message.status === 'pending' || message.status === 'sending') return <Clock size={14} color={theme.colors.textMuted} />;
    if (message.status === 'failed') return <AlertCircle size={14} color={theme.colors.danger} />;
    if (message.status === 'read') return <CheckCheck size={14} color={theme.colors.readTick} />;
    if (message.status === 'delivered') return <CheckCheck size={14} color={theme.colors.textMuted} />;
    return <Check size={14} color={theme.colors.textMuted} />;
  };

  const reactionEntries = Object.entries(message.reactions || {});

  return (
    <Pressable
      onLongPress={onLongPress}
      style={[
        styles.row,
        { justifyContent: isMine ? 'flex-end' : 'flex-start' }
      ]}
    >
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: bg,
            borderColor: isAi ? theme.colors.aiAccent : theme.colors.border,
            borderWidth: isAi ? 1 : StyleSheet.hairlineWidth
          }
        ]}
      >
        {!isMine && message.senderName ? (
          <View style={styles.senderRow}>
            {isAi ? <Sparkles size={13} color={theme.colors.aiAccent} /> : null}
            <Text style={{ color: isAi ? theme.colors.aiAccent : theme.colors.primary, fontWeight: '700', fontSize: 12 }}>
              {message.senderName}
            </Text>
          </View>
        ) : null}

        {message.deletedForEveryone ? (
          <Text style={{ color: theme.colors.textMuted, fontStyle: 'italic', fontSize: 14 }}>
            تم حذف هذه الرسالة
          </Text>
        ) : message.type === 'voice' ? (
          <View style={styles.voiceRow}>
            <Pressable onPress={() => setPlaying((p) => !p)} style={[styles.playBtn, { backgroundColor: theme.colors.primary }]}>
              {playing ? <Pause size={16} color="#fff" /> : <Play size={16} color="#fff" />}
            </Pressable>
            <View style={styles.waveWrap}>
              {[10, 18, 12, 22, 16, 26, 14, 20, 12, 18, 10].map((h, i) => (
                <View key={i} style={[styles.waveBar, { height: h, backgroundColor: theme.colors.primary }]} />
              ))}
            </View>
            <Pressable
              onPress={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
              style={[styles.speedBadge, { backgroundColor: theme.colors.surfaceAlt }]}
            >
              <Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: '700' }}>{SPEEDS[speedIdx]}x</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={{ color: theme.colors.text, fontSize: 15, lineHeight: 22 }}>{message.body}</Text>
        )}

        <View style={styles.meta}>
          {message.isPinned ? <Pin size={12} color={theme.colors.textMuted} /> : null}
          {message.isStarredBy?.length ? <Star size={12} color={theme.colors.warning} /> : null}
          {message.editedAt ? <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>معدّلة</Text> : null}
          <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
            {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          {renderTick()}
        </View>

        {reactionEntries.length > 0 ? (
          <View style={styles.reactions}>
            {reactionEntries.map(([emoji, users]) => (
              <Pressable
                key={emoji}
                onPress={() => onReact?.(emoji)}
                style={[styles.reactionPill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
              >
                <Text style={{ fontSize: 12 }}>{emoji} {users.length}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: 12, marginVertical: 4 },
  bubble: { maxWidth: '82%', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, gap: 4 },
  senderRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 5, marginTop: 2 },
  voiceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  playBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  waveWrap: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 28 },
  waveBar: { width: 3, borderRadius: 2, opacity: 0.85 },
  speedBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  reactions: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 },
  reactionPill: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 6, paddingVertical: 2 }
});
