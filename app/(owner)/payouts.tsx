import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius, shadow } from '../../constants/theme';
import { apiGetGymPayments, Payment } from '../../api/payments';
import { apiGetPlan } from '../../api/memberships';
import { Plan } from '../../data/mockData';
import { useMyGym } from '../../hooks/useMyGym';
import Badge from '../../components/Badge';
import ErrorState from '../../components/ErrorState';

const statusTone = { SUCCESS: 'volt', PENDING: 'neutral', FAILED: 'ink' } as const;

export default function Payouts() {
  const { gym, isLoading: isGymLoading, error: gymError, retry: retryGym } = useMyGym();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [plansById, setPlansById] = useState<Record<string, Plan>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!gym) return;
    setError(null);
    try {
      const data = await apiGetGymPayments(gym.id);
      setPayments(data);
      const uniquePlanIds = [...new Set(data.map((p) => p.planId))];
      const planResults = await Promise.all(uniquePlanIds.map((id) => apiGetPlan(id).catch(() => null)));
      setPlansById(Object.fromEntries(planResults.filter((p): p is Plan => p != null).map((p) => [p.id, p])));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach the membership service.');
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

  const totalPaid = payments.filter((p) => p.status === 'SUCCESS').reduce((sum, p) => sum + p.amount, 0);

  return (
    <View style={styles.container}>
      <Pressable onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={20} color={colors.ink} />
      </Pressable>
      <Text style={type.eyebrow}>Account</Text>
      <Text style={[type.h1, { marginBottom: spacing.md }]}>Payouts</Text>

      {isGymLoading ? (
        <ActivityIndicator color={colors.signal} style={{ marginTop: spacing.xl }} />
      ) : gymError ? (
        <ErrorState message={gymError} onRetry={retryGym} />
      ) : !gym ? (
        <Text style={[type.body, { color: colors.steel }]}>Create a gym profile first to see payouts.</Text>
      ) : isLoading ? (
        <ActivityIndicator color={colors.signal} style={{ marginTop: spacing.xl }} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <>
          <View style={[styles.totalCard, shadow.card]}>
            <Text style={[type.caption, { color: colors.steel }]}>Total received</Text>
            <Text style={styles.totalValue}>GH₵{totalPaid.toFixed(0)}</Text>
          </View>
          <FlatList
            data={payments}
            keyExtractor={(p) => p.id}
            contentContainerStyle={{ paddingBottom: spacing.xl }}
            renderItem={({ item }) => {
              const plan = plansById[item.planId];
              return (
                <View style={[styles.row, shadow.card]}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.bodyMedium}>{plan?.name ?? 'Plan unavailable'}</Text>
                    <Text style={[type.caption, { color: colors.steel }]}>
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
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete, padding: spacing.lg, paddingTop: spacing.xl },
  backBtn: { backgroundColor: colors.surface, borderRadius: radius.pill, padding: spacing.sm, alignSelf: 'flex-start', marginBottom: spacing.md },
  totalCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md },
  totalValue: { fontFamily: 'BebasNeue_400Regular', fontSize: 32, color: colors.signal },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
});
