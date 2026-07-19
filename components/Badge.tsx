import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing, type } from '../constants/theme';

type Tone = 'volt' | 'ink' | 'signal' | 'neutral';

const toneMap: Record<Tone, { bg: string; fg: string }> = {
  volt: { bg: colors.volt, fg: colors.voltInk },
  ink: { bg: colors.ink, fg: colors.surface },
  signal: { bg: colors.signal, fg: colors.surface },
  neutral: { bg: colors.concrete, fg: colors.steel },
};

export default function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const t = toneMap[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      <Text style={[type.caption, { color: t.fg, fontFamily: 'Inter_600SemiBold' }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
});
