import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius } from '../constants/theme';

// Replaces the old pattern of silently falling back to mock data when a
// backend call failed — the user sees what actually went wrong and can retry
// instead of unknowingly looking at fake data that looked identical to real data.
export default function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.container}>
      <Ionicons name="cloud-offline-outline" size={28} color={colors.steel} />
      <Text style={[type.body, { color: colors.steel, textAlign: 'center', marginTop: spacing.sm, marginBottom: spacing.md }]}>
        {message}
      </Text>
      <Pressable style={styles.retryBtn} onPress={onRetry}>
        <Ionicons name="refresh" size={16} color={colors.ink} />
        <Text style={[type.bodyMedium, { marginLeft: spacing.xs }]}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.steelLight,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
});
