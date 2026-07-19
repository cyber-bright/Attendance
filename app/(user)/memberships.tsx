import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { colors, spacing, type, radius, shadow } from '../../constants/theme';
import { Gym, Plan, Subscription } from '../../data/mockData';
import { apiGetMySubscriptions, apiGetPlan } from '../../api/memberships';
import { apiGetGym } from '../../api/gyms';
import Badge from '../../components/Badge';
import ErrorState from '../../components/ErrorState';

const statusTone = { active: 'volt', pending: 'neutral', cancelled: 'ink' } as const;

export default function Memberships() {
  const [subs, setSubs] = useState<Subscription[]>([]);
  // Gym and plan names live on different services than the subscription itself,
  // so they're fetched separately per subscription and cached here.
  const [gymsById, setGymsById] = useState<Record<string, Gym>>({});
  const [plansById, setPlansById] = useState<Record<string, Plan>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await apiGetMySubscriptions();
      setSubs(data);

      const uniqueGymIds = [...new Set(data.map((s) => s.gymId))];
      const uniquePlanIds = [...new Set(data.map((s) => s.planId))];

      const [gymResults, planResults] = await Promise.all([
        Promise.all(uniqueGymIds.map((id) => apiGetGym(id).catch(() => null))),
        Promise.all(uniquePlanIds.map((id) => apiGetPlan(id).catch(() => null))),
      ]);

      setGymsById(
        Object.fromEntries(gymResults.filter((g): g is Gym => g != null).map((g) => [g.id, g]))
      );
      setPlansById(
        Object.fromEntries(planResults.filter((p): p is Plan => p != null).map((p) => [p.id, p]))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach the membership service.');
    }
  }, []);

  useEffect(() => {
    setIsLoading(true);
    load().finally(() => setIsLoading(false));
  }, [load]);

  return (
    <View style={styles.container}>
      <Text style={type.eyebrow}>Your gym access</Text>
      <Text style={[type.h1, { marginBottom: spacing.md }]}>Memberships</Text>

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
            const gym = gymsById[item.gymId];
            const plan = plansById[item.planId];
            // A single gym/plan lookup failing (deleted record, one bad request
            // among many parallel calls) used to make the whole row vanish with
            // no indication a membership was ever hidden. Render what's known
            // instead of silently dropping it.
            return (
              <View style={[styles.card, shadow.card]}>
                <View style={[styles.stripe, { backgroundColor: gym?.color ?? colors.steelLight }]} />
                <View style={styles.body}>
                  <View style={styles.row}>
                    <Text style={type.h2}>{gym?.name ?? 'Gym unavailable'}</Text>
                    <Badge label={item.status} tone={statusTone[item.status]} />
                  </View>
                  <Text style={[type.bodyMedium, { color: colors.steel, marginTop: 2 }]}>
                    {plan?.name ?? 'Plan details unavailable'}
                  </Text>
                  <Text style={[type.caption, { color: colors.steel, marginTop: spacing.xs }]}>
                    Since {new Date(item.startedOn).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={type.body}>No memberships yet. Head to Discover to subscribe to a gym.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete, padding: spacing.lg, paddingTop: spacing.xl },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  stripe: { width: 8 },
  body: { flex: 1, padding: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  empty: { paddingTop: spacing.xl, alignItems: 'center' },
});
