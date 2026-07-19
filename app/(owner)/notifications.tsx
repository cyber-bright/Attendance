import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius } from '../../constants/theme';
import { useMyGym } from '../../hooks/useMyGym';
import { loadOwnerNotificationEvents } from '../../lib/ownerNotifications';
import ErrorState from '../../components/ErrorState';
import NotificationRow, { NotificationEvent } from '../../components/NotificationRow';

// Same approach as the member side: no separate notifications backend, just a
// read model over the subscribers and payments this owner can already see.
// The actual event-building logic lives in lib/ownerNotifications.ts, shared
// with (owner)/_layout.tsx's launch-time banner check.
export default function OwnerNotifications() {
  const { gym, isLoading: isGymLoading, error: gymError, retry: retryGym } = useMyGym();
  const [events, setEvents] = useState<NotificationEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!gym) return;
    setError(null);
    try {
      setEvents(await loadOwnerNotificationEvents(gym.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load notifications.');
    }
  }, [gym]);

  useEffect(() => {
    if (isGymLoading) return;
    if (!gym) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    load().finally(() => setIsLoading(false));
  }, [gym, isGymLoading, load]);

  return (
    <View style={styles.container}>
      <Pressable onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={20} color={colors.ink} />
      </Pressable>
      <Text style={type.eyebrow}>Account</Text>
      <Text style={[type.h1, { marginBottom: spacing.md }]}>Notifications</Text>

      {isGymLoading ? (
        <ActivityIndicator color={colors.signal} style={{ marginTop: spacing.xl }} />
      ) : gymError ? (
        <ErrorState message={gymError} onRetry={retryGym} />
      ) : !gym ? (
        <Text style={[type.body, { color: colors.steel }]}>Create a gym profile first to see notifications.</Text>
      ) : isLoading ? (
        <ActivityIndicator color={colors.signal} style={{ marginTop: spacing.xl }} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <FlatList
          data={events}
          keyExtractor={(e) => e.id}
          contentContainerStyle={{ paddingBottom: spacing.xl }}
          renderItem={({ item }) => <NotificationRow event={item} />}
          ListEmptyComponent={
            <Text style={[type.body, { color: colors.steel, marginTop: spacing.lg }]}>
              Nothing yet — new subscribers and payments will show up here.
            </Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete, padding: spacing.lg, paddingTop: spacing.xl },
  backBtn: {
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: spacing.sm,
    alignSelf: 'flex-start',
    marginBottom: spacing.md,
  },
});
