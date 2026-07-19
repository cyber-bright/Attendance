import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { colors, spacing, type, radius, shadow } from '../../constants/theme';
import { Plan, Subscription } from '../../data/mockData';
import { apiGetGymSubscribers, apiGetPlan } from '../../api/memberships';
import { useMyGym } from '../../hooks/useMyGym';
import Badge from '../../components/Badge';
import ErrorState from '../../components/ErrorState';

const statusTone = { active: 'volt', pending: 'neutral', cancelled: 'ink' } as const;

export default function Subscribers() {
  const { gym, isLoading: isGymLoading } = useMyGym();
  const gymId = gym?.id;
  const [subs, setSubs] = useState<Subscription[]>([]);
  // Plan names live on the same service, but the app never fetches a whole
  // gym's plans here — just the ones referenced by its subscribers.
  const [plansById, setPlansById] = useState<Record<string, Plan>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!gymId) return;
    setError(null);
    try {
      const data = await apiGetGymSubscribers(gymId);
      setSubs(data);

      const uniquePlanIds = [...new Set(data.map((s) => s.planId))];
      const planResults = await Promise.all(uniquePlanIds.map((id) => apiGetPlan(id).catch(() => null)));
      setPlansById(
        Object.fromEntries(planResults.filter((p): p is Plan => p != null).map((p) => [p.id, p]))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach the membership service.');
    }
  }, [gymId]);

  useEffect(() => {
    if (isGymLoading) return;
    if (!gymId) {
      setSubs([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    load().finally(() => setIsLoading(false));
  }, [gymId, isGymLoading, load]);

  return (
    <View style={styles.container}>
      <Text style={type.eyebrow}>Members</Text>
      <Text style={[type.h1, { marginBottom: spacing.md }]}>Subscribers</Text>

      {isLoading ? (
        <ActivityIndicator color={colors.signal} style={{ marginTop: spacing.xl }} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <FlatList
          data={subs}
          keyExtractor={(s) => s.id}
          contentContainerStyle={{ paddingTop: spacing.sm, paddingBottom: spacing.xl }}
          renderItem={({ item }) => {
            const plan = plansById[item.planId];
            const initial = item.userName ? item.userName.charAt(0) : '?';
            return (
              <View style={[styles.row, shadow.card]}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{initial}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={type.bodyMedium}>{item.userName}</Text>
                  <Text style={[type.caption, { color: colors.steel }]}>{plan?.name ?? '—'}</Text>
                </View>
                <Badge label={item.status} tone={statusTone[item.status]} />
              </View>
            );
          }}
          ListEmptyComponent={<Text style={[type.body, { color: colors.steel }]}>No subscribers yet.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete, padding: spacing.lg, paddingTop: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.volt, fontFamily: 'Inter_700Bold' },
});
