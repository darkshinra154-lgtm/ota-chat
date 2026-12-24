import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { CalendarClock, Info, Phone, Send, Sparkles, Video } from 'lucide-react-native';
import { AI_ASSISTANT_ENTITY, WS_EVENTS, type ChatMessage, type MessageMention } from '@digital/shared';
import { DigitalApi } from '@/services/api';
import { getSocket } from '@/services/socket';
import { useAppStore } from '@/stores/appStore';
import { ChatBubble } from '@/components/ChatBubble';
import { MentionPicker, type MentionOption } from '@/components/MentionPicker';
import { VoiceRecorder } from '@/components/VoiceRecorder';
import { useDigitalTheme, useStrings } from '@/components/UI';

export default function ChatRoomScreen() {
  const { id, title, type } = useLocalSearchParams<{ id: string; title?: string; type?: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const theme = useDigitalTheme();
  const { t } = useStrings();
  const user = useAppStore((s) => s.user);
  const aiTyping = useAppStore((s) => s.aiTypingConversations[id || ''] || false);
  const enqueueOffline = useAppStore((s) => s.enqueueOfflineMessage);
  const setDraft = useAppStore((s) => s.setDraft);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [pendingMentions, setPendingMentions] = useState<MessageMention[]>([]);
  const [showMentions, setShowMentions] = useState(false);
  const [members, setMembers] = useState<any[]>([]);

  useEffect(() => {
    navigation.setOptions({
      title: title || 'محادثة',
      headerRight: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 8 }}>
          <Pressable
            onPress={async () => {
              const res = await DigitalApi.startCall({ conversationId: id, kind: 'audio' });
              router.push({ pathname: '/calls/[id]', params: { id: res.call.id, kind: 'audio' } });
            }}
          >
            <Phone size={20} color={theme.colors.text} />
          </Pressable>
          <Pressable
            onPress={async () => {
              const res = await DigitalApi.startCall({ conversationId: id, kind: 'video' });
              router.push({ pathname: '/calls/[id]', params: { id: res.call.id, kind: 'video' } });
            }}
          >
            <Video size={20} color={theme.colors.text} />
          </Pressable>
          <Pressable
            onPress={() =>
              router.push(type === 'group' ? { pathname: '/groups/[id]', params: { id } } : { pathname: '/contacts/[id]', params: { id } })
            }
          >
            <Info size={20} color={theme.colors.text} />
          </Pressable>
        </View>
      )
    });
  }, [navigation, title, id, type, theme]);

  useEffect(() => {
    if (!id) return;
    DigitalApi.listMessages(id).then(setMessages).catch(() => {});
    DigitalApi.markRead(id).catch(() => {});
    if (type === 'group') {
      DigitalApi.getGroup(id).then((g) => setMembers(g.members || [])).catch(() => {});
    }

    const sock = getSocket();
    sock?.emit('chat:join', { conversationId: id });
    const onNew = (msg: ChatMessage) => {
      if (msg.conversationId !== id) return;
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    };
    const onEdited = (msg: ChatMessage) => {
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));
    };
    const onReaction = ({ messageId, reactions }: any) => {
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, reactions } : m)));
    };
    sock?.on(WS_EVENTS.MESSAGE_NEW, onNew);
    sock?.on(WS_EVENTS.MESSAGE_EDITED, onEdited);
    sock?.on(WS_EVENTS.MESSAGE_REACTION, onReaction);
    return () => {
      sock?.off(WS_EVENTS.MESSAGE_NEW, onNew);
      sock?.off(WS_EVENTS.MESSAGE_EDITED, onEdited);
      sock?.off(WS_EVENTS.MESSAGE_REACTION, onReaction);
    };
  }, [id, type]);

  function onChangeInput(text: string) {
    setInput(text);
    setDraft(id, text);
    setShowMentions(text.endsWith('@') || /@\S*$/.test(text));
  }

  function handleSelectMention(opt: MentionOption) {
    const nextText = input.replace(/@\S*$/, `${opt.handle} `);
    setInput(nextText);
    setPendingMentions((prev) => [...prev, { type: opt.type, entityId: opt.entityId, displayText: opt.handle }]);
    setShowMentions(false);
  }

  async function sendText() {
    const trimmed = input.trim();
    if (!trimmed) return;
    const clientMessageId = `cli_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    // Ensure @AI mention entity is registered when selected or typed explicitly
    const mentions = [...pendingMentions];
    if (/(@ai|@meta\s*ai|@digital\s*ai)\b/i.test(trimmed) && !mentions.some((m) => m.type === 'ai')) {
      mentions.push({ type: 'ai', entityId: AI_ASSISTANT_ENTITY.id, displayText: '@AI' });
    }

    setInput('');
    setPendingMentions([]);
    setDraft(id, '');
    try {
      const { message } = await DigitalApi.sendMessage(id, {
        clientMessageId,
        type: 'text',
        body: trimmed,
        mentions
      });
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
    } catch {
      enqueueOffline({ clientMessageId, conversationId: id, body: trimmed, type: 'text', createdAt: new Date().toISOString() });
      Alert.alert('دون اتصال', t.chat.offlineQueue);
    }
  }

  async function handleMessageActions(msg: ChatMessage) {
    Alert.alert('خيارات الرسالة', msg.body || '', [
      { text: '❤️ تفاعل', onPress: () => DigitalApi.toggleReaction(msg.id, '❤️').catch(() => {}) },
      { text: 'تثبيت / فك التثبيت', onPress: () => DigitalApi.pinMessage(msg.id, !msg.isPinned).catch(() => {}) },
      { text: 'نجمة', onPress: () => DigitalApi.toggleStar(msg.id).catch(() => {}) },
      {
        text: 'حذف لي فقط',
        style: 'destructive',
        onPress: () => DigitalApi.deleteMessage(msg.id, false).then(() => setMessages((p) => p.filter((x) => x.id !== msg.id)))
      },
      { text: 'إلغاء', style: 'cancel' }
    ]);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ paddingVertical: 12 }}
        renderItem={({ item }) => (
          <ChatBubble
            message={item}
            isMine={item.senderId === user?.id}
            onLongPress={() => handleMessageActions(item)}
            onReact={(emoji) => DigitalApi.toggleReaction(item.id, emoji).catch(() => {})}
          />
        )}
      />

      {aiTyping ? (
        <View style={[styles.aiTypingRow, { backgroundColor: theme.colors.aiSoft }]}>
          <Sparkles size={14} color={theme.colors.aiAccent} />
          <Text style={{ color: theme.colors.aiAccent, fontSize: 12, fontWeight: '700' }}>{t.chat.aiTyping}</Text>
        </View>
      ) : null}

      <MentionPicker visible={showMentions} members={members} onSelect={handleSelectMention} />

      <View style={[styles.composer, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border }]}>
        <Pressable
          onPress={() => {
            if (!input.trim()) return Alert.alert('الجدولة', 'اكتب نص الرسالة أولاً ثم اضغط جدولة.');
            const sendAt = new Date(Date.now() + 5 * 60_000).toISOString();
            DigitalApi.scheduleMessage(id, { body: input.trim(), sendAt })
              .then(() => {
                setInput('');
                Alert.alert('تمت الجدولة', 'سيُرسل الخادم الرسالة بعد 5 دقائق حتى لو كان التطبيق مغلقاً.');
              })
              .catch((e) => Alert.alert('خطأ', e.message));
          }}
          hitSlop={8}
        >
          <CalendarClock size={20} color={theme.colors.textSecondary} />
        </Pressable>

        <TextInput
          value={input}
          onChangeText={onChangeInput}
          placeholder={t.chat.placeholder}
          placeholderTextColor={theme.colors.textMuted}
          style={[styles.input, { backgroundColor: theme.colors.surfaceAlt, color: theme.colors.text }]}
          multiline
        />

        {input.trim() ? (
          <Pressable onPress={sendText} style={[styles.sendBtn, { backgroundColor: theme.colors.primary }]}>
            <Send size={18} color="#fff" />
          </Pressable>
        ) : (
          <VoiceRecorder
            onRecorded={(uri) =>
              DigitalApi.sendMessage(id, {
                clientMessageId: `voice_${Date.now()}`,
                type: 'voice',
                body: 'رسالة صوتية',
                attachments: [{ id: `att_${Date.now()}`, kind: 'voice', url: uri, mimeType: 'audio/m4a', sizeBytes: 0 }]
              }).catch(() => {})
            }
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  aiTypingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 8, borderTopWidth: 1 },
  input: { flex: 1, minHeight: 42, maxHeight: 110, borderRadius: 21, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }
});
