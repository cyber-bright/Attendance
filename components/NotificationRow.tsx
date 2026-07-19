import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius, shadow } from '../constants/theme';

export type NotificationTone = 'volt' | 'signal' | 'neutral' | 'ink';

const toneMap: Record<NotificationTone, { bg: string; fg: string }> = {
  volt: { bg: colors.volt, fg: colors.voltInk },
  signal: { bg: colors.signal, fg: colors.surface },
  neutral: { bg: colors.concrete, fg: colors.steel },
  ink: { bg: colors.ink, fg: colors.surface },
};

export type NotificationEvent = {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: NotificationTone;
  title: string;
  subtitle: string;
  date: string; // ISO — used for sorting and the displayed timestamp
  onPress?: () => void;
};

export default function NotificationRow({ event }: { event: NotificationEvent }) {
  const t = toneMap[event.tone];
  const content = (
    <View style={[styles.row, shadow.card]}>
      <View style={[styles.iconWrap, { backgroundColor: t.bg }]}>
        <Ionicons name={event.icon} size={18} color={t.fg} />
      </View>
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={type.bodyMedium}>{event.title}</Text>
        <Text style={[type.caption, { color: colors.steel, marginTop: 2 }]}>{event.subtitle}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[type.caption, { color: colors.steel }]}>{formatWhen(event.date)}</Text>
        {event.onPress && <Ionicons name="chevron-forward" size={16} color={colors.steel} style={{ marginTop: 4 }} />}
      </View>
    </View>
  );

  if (!event.onPress) return content;
  return <Pressable onPress={event.onPress}>{content}</Pressable>;
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '';
  const days = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
