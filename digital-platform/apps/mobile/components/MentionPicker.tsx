import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Sparkles, Users } from 'lucide-react-native';
import { AI_ASSISTANT_ENTITY } from '@digital/shared';
import { useDigitalTheme } from '@/components/UI';

export interface MentionOption {
  type: 'ai' | 'all' | 'user';
  entityId: string;
  label: string;
  handle: string;
}

export function MentionPicker({
  visible,
  members = [],
  onSelect
}: {
  visible: boolean;
  members?: Array<{ userId: string; displayName?: string; username?: string }>;
  onSelect: (option: MentionOption) => void;
}) {
  const theme = useDigitalTheme();
  if (!visible) return null;

  const options: MentionOption[] = [
    {
      type: 'ai',
      entityId: AI_ASSISTANT_ENTITY.id,
      label: AI_ASSISTANT_ENTITY.displayNameAr,
      handle: '@AI'
    },
    {
      type: 'all',
      entityId: 'all',
      label: 'إشارة للجميع',
      handle: '@all'
    },
    ...members.map((m) => ({
      type: 'user' as const,
      entityId: m.userId,
      label: m.displayName || m.userId,
      handle: `@${m.username || 'member'}`
    }))
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 190 }}>
        {options.map((opt) => (
          <Pressable
            key={`${opt.type}_${opt.entityId}`}
            onPress={() => onSelect(opt)}
            style={[styles.item, { borderBottomColor: theme.colors.border }]}
          >
            <View
              style={[
                styles.iconBox,
                { backgroundColor: opt.type === 'ai' ? theme.colors.aiSoft : theme.colors.primarySoft }
              ]}
            >
              {opt.type === 'ai' ? (
                <Sparkles size={16} color={theme.colors.aiAccent} />
              ) : (
                <Users size={16} color={theme.colors.primary} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 14 }}>{opt.label}</Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{opt.handle}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderTopWidth: 1, borderBottomWidth: 1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  iconBox: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' }
});
