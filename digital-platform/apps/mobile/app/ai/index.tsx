import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Send, Sparkles, Trash2 } from 'lucide-react-native';
import type { ChatMessage } from '@digital/shared';
import { DigitalApi } from '@/services/api';
import { ChatBubble } from '@/components/ChatBubble';
import { useAppStore } from '@/stores/appStore';
import { useDigitalTheme } from '@/components/UI';

const QUICK_PROMPTS = ['لخّص هذه الفكرة في نقاط', 'ترجم إلى الإنجليزية باحترافية', 'اقترح رداً مهذباً', 'ساعدني في كتابة رسالة'];

export default function AiAssistantScreen() {
  const theme = useDigitalTheme();
  const user = useAppStore((s) => s.user);
  const remoteConfig = useAppStore((s) => s.remoteConfig);
  const [convId, setConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState('');

  useEffect(() => {
    DigitalApi.getAiConversation()
      .then((c) => {
        setConvId(c.id);
        return DigitalApi.listMessages(c.id);
      })
      .then(setMessages)
      .catch(() => {});
  }, []);

  async function send(textToSend?: string) {
    const body = (textToSend ?? prompt).trim();
    if (!body || !convId) return;
    setPrompt('');
    const { message } = await DigitalApi.sendMessage(convId, {
      clientMessageId: `ai_u_${Date.now()}`,
      type: 'text',
      body
    });
    setMessages((prev) => [...prev, message]);
    setTimeout(() => {
      DigitalApi.listMessages(convId).then(setMessages).catch(() => {});
    }, 1500);
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={[styles.headerCard, { backgroundColor: theme.colors.aiSoft, borderBottomColor: theme.colors.aiAccent }]}>
        <Sparkles size={18} color={theme.colors.aiAccent} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.colors.text, fontWeight: '700' }}>مساعد ديجيتال الذكي (@AI)</Text>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
            المزود النشط: {remoteConfig?.ai?.activeProvider || 'gemini'} · {remoteConfig?.ai?.activeModel || ''}
          </Text>
        </View>
        <Pressable onPress={() => DigitalApi.clearAiMemory().catch(() => {})} hitSlop={8}>
          <Trash2 size={18} color={theme.colors.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.promptRow}>
        {QUICK_PROMPTS.map((q) => (
          <Pressable key={q} onPress={() => send(q)} style={[styles.chip, { backgroundColor: theme.colors.surfaceAlt }]}>
            <Text style={{ color: theme.colors.text, fontSize: 12 }}>{q}</Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ paddingVertical: 10 }}
        renderItem={({ item }) => <ChatBubble message={item} isMine={item.senderId === user?.id} />}
      />

      <View style={[styles.composer, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border }]}>
        <TextInput
          value={prompt}
          onChangeText={setPrompt}
          placeholder="اسأل مساعد ديجيتال الذكي..."
          placeholderTextColor={theme.colors.textMuted}
          style={[styles.input, { backgroundColor: theme.colors.surfaceAlt, color: theme.colors.text }]}
        />
        <Pressable onPress={() => send()} style={[styles.sendBtn, { backgroundColor: theme.colors.aiAccent }]}>
          <Send size={18} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: 1 },
  promptRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 10 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderTopWidth: 1 },
  input: { flex: 1, minHeight: 42, borderRadius: 21, paddingHorizontal: 14 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }
});
