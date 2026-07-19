import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius } from '../../constants/theme';
import { apiGetMySubscriptions, apiGetPlan } from '../../api/memberships';
import { apiGetMyPayments } from '../../api/payments';
import { apiGetGym } from '../../api/gyms';
import ErrorState from '../../components/ErrorState';
import NotificationRow, { NotificationEvent } from '../../components/NotificationRow';

// Everything here is derived from data the app already has (payments,
// subscriptions) — there's no separate notifications backend. This is a read
// model over existing endpoints, not a new data source.
export default function MemberNotifications() {
  const [events, setEvents] = useState<NotificationEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [subs, payments] = await Promise.all([apiGetMySubscriptions(), apiGetMyPayments()]);

      const gymIds = [...new Set([...subs.map((s) => s.gymId), ...payments.map((p) => p.gymId)])];
      const gyms = await Promise.all(gymIds.map((id) => apiGetGym(id).catch(() => null)));
      const gymNameById = Object.fromEntries(
        gyms.filter((g): g is NonNullable<typeof g> => g != null).map((g) => [g.id, g.name])
      );

      const list: NotificationEvent[] = [];

      // Queued plan due, and plans expiring soon — both read off subscription
      // rows, since that's where the backend's lazy expiry sweep and
      // queuedPlanId live (see SubscriptionServiceImpl.getSubscriptionsByMember).
      for (const sub of subs) {
        const gymName = gymNameById[sub.gymId] ?? 'your gym';
        if (sub.status === 'cancelled' && sub.queuedPlanId) {
          const queuedPlanId = sub.queuedPlanId;
          list.push({
            id: `queued-${sub.id}`,
            icon: 'time-outline',
            tone: 'signal',
            title: 'Queued plan is due',
            subtitle: `Your plan at ${gymName} ended — tap to pay for your queued plan`,
            date: sub.endDate,
            onPress: async () => {
              try {
                const plan = await apiGetPlan(queuedPlanId);
                router.push({
                  pathname: '/(user)/momo-payment',
                  params: {
                    gymId: sub.gymId,
                    planId: plan.id,
                    planName: plan.name,
                    price: String(plan.price),
                    period: plan.period,
                  },
                });
              } catch {
                // Plan lookup failed — nothing sensible to navigate to.
              }
            },
          });
        } else if (sub.status === 'active') {
          const daysLeft = Math.ceil((new Date(sub.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          if (daysLeft >= 0 && daysLeft <= 3) {
            list.push({
              id: `expiring-${sub.id}`,
              icon: 'alert-circle-outline',
              tone: 'neutral',
              title: 'Plan expiring soon',
              subtitle: `Your plan at ${gymName} ends ${daysLeft === 0 ? 'today' : `in ${daysLeft}d`}`,
              date: new Date().toISOString(),
            });
          }
        }
      }

      for (const p of payments) {
        const gymName = gymNameById[p.gymId] ?? 'your gym';
        if (p.status === 'SUCCESS') {
          list.push({
            id: `pay-${p.id}`,
            icon: 'checkmark-circle-outline',
            tone: 'volt',
            title: 'Payment successful',
            subtitle: `GHS ${p.amount} paid to ${gymName}`,
            date: p.createdAt,
          });
        } else if (p.status === 'FAILED') {
          list.push({
            id: `pay-${p.id}`,
            icon: 'close-circle-outline',
            tone: 'ink',
            title: 'Payment failed',
            subtitle: `GHS ${p.amount} to ${gymName} did not go through`,
            date: p.createdAt,
          });
        } else {
          list.push({
            id: `pay-${p.id}`,
            icon: 'hourglass-outline',
            tone: 'neutral',
            title: 'Payment processing',
            subtitle: `GHS ${p.amount} to ${gymName}`,
            date: p.createdAt,
          });
        }
      }

      list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setEvents(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load notifications.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setIsLoading(true);
      load().finally(() => setIsLoading(false));
    }, [load])
  );

  return (
    <View style={styles.container}>
      <Pressable onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={20} color={colors.ink} />
      </Pressable>
      <Text style={type.eyebrow}>Account</Text>
      <Text style={[type.h1, { marginBottom: spacing.md }]}>Notifications</Text>

      {isLoading ? (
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
              Nothing yet — payment updates and plan reminders will show up here.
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
