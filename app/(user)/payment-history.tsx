import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius, shadow } from '../../constants/theme';
import { apiGetMyPayments, Payment } from '../../api/payments';
import { apiGetGym } from '../../api/gyms';
import { apiGetPlan } from '../../api/memberships';
import { Gym, Plan } from '../../data/mockData';
import Badge from '../../components/Badge';
import ErrorState from '../../components/ErrorState';

const statusTone = { SUCCESS: 'volt', PENDING: 'neutral', FAILED: 'ink' } as const;

export default function PaymentHistory() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [gymsById, setGymsById] = useState<Record<string, Gym>>({});
  const [plansById, setPlansById] = useState<Record<string, Plan>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await apiGetMyPayments();
      setPayments(data);

      const uniqueGymIds = [...new Set(data.map((p) => p.gymId))];
      const uniquePlanIds = [...new Set(data.map((p) => p.planId))];
      const [gymResults, planResults] = await Promise.all([
        Promise.all(uniqueGymIds.map((id) => apiGetGym(id).catch(() => null))),
        Promise.all(uniquePlanIds.map((id) => apiGetPlan(id).catch(() => null))),
      ]);
      setGymsById(Object.fromEntries(gymResults.filter((g): g is Gym => g != null).map((g) => [g.id, g])));
      setPlansById(Object.fromEntries(planResults.filter((p): p is Plan => p != null).map((p) => [p.id, p])));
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
      <Pressable onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={20} color={colors.ink} />
      </Pressable>
      <Text style={type.eyebrow}>Account</Text>
      <Text style={[type.h1, { marginBottom: spacing.md }]}>Payment history</Text>

      {isLoading ? (
        <ActivityIndicator color={colors.signal} style={{ marginTop: spacing.xl }} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <FlatList
          data={payments}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ paddingBottom: spacing.xl }}
          renderItem={({ item }) => {
            const gym = gymsById[item.gymId];
            const plan = plansById[item.planId];
            return (
              <View style={[styles.row, shadow.card]}>
                <View style={{ flex: 1 }}>
                  <Text style={type.bodyMedium}>{gym?.name ?? 'Gym unavailable'}</Text>
                  <Text style={[type.caption, { color: colors.steel }]}>{plan?.name ?? 'Plan unavailable'}</Text>
                  <Text style={[type.caption, { color: colors.steel, marginTop: 2 }]}>
                    {new Date(item.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={type.bodyMedium}>GH₵{item.amount}</Text>
                  <Badge label={item.status} tone={statusTone[item.status]} />
                </View>
              </View>
            );
          }}
          ListEmptyComponent={<Text style={[type.body, { color: colors.steel }]}>No payments yet.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete, padding: spacing.lg, paddingTop: spacing.xl },
  backBtn: { backgroundColor: colors.surface, borderRadius: radius.pill, padding: spacing.sm, alignSelf: 'flex-start', marginBottom: spacing.md },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
});
