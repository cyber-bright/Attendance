import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, radius, spacing, type, shadow } from '../constants/theme';
import { Gym } from '../data/mockData';
import Badge from './Badge';

export default function GymCard({ gym, onPress }: { gym: Gym; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, shadow.card, { opacity: pressed ? 0.9 : 1 }]}>
      <View style={[styles.stripe, { backgroundColor: gym.color }]} />
      <View style={styles.body}>
        <View style={styles.headerRow}>
          <Text style={type.h2}>{gym.name}</Text>
          <View style={styles.rating}>
            <Text style={styles.ratingText}>{gym.rating != null ? gym.rating.toFixed(1) : 'New'}</Text>
          </View>
        </View>
        <Text style={[type.body, { color: colors.steel, marginTop: 2 }]}>{gym.location}</Text>
        <View style={styles.tags}>
          {gym.tags.map((t) => (
            <Badge key={t} label={t} tone="neutral" />
          ))}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  stripe: { width: 8 },
  body: { flex: 1, padding: spacing.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  rating: {
    backgroundColor: colors.ink,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  ratingText: { color: colors.volt, fontFamily: 'Inter_700Bold', fontSize: 12 },
  tags: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm, flexWrap: 'wrap' },
});
