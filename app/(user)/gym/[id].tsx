import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius } from '../../../constants/theme';
import { Gym, Plan } from '../../../data/mockData';
import { apiGetGym } from '../../../api/gyms';
import { apiListPlans, apiGetMySubscriptions, apiQueuePlan } from '../../../api/memberships';
import Badge from '../../../components/Badge';
import PlanCard from '../../../components/PlanCard';
import ErrorState from '../../../components/ErrorState';

type ActiveSub = { planId: string; endDate: string };

export default function GymDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [gym, setGym] = useState<Gym | null | undefined>(undefined); // undefined = loading
  const [gymPlans, setGymPlans] = useState<Plan[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [subscribedPlanId, setSubscribedPlanId] = useState<string | null>(null);
  const [activeSub, setActiveSub] = useState<ActiveSub | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const [g, p, subs] = await Promise.all([
        apiGetGym(id),
        apiListPlans(id),
        apiGetMySubscriptions().catch(() => []),
      ]);
      setGym(g);
      setGymPlans(Array.isArray(p) ? p : []);
      // Reflect an already-active subscription so "Subscribe" doesn't invite
      // a duplicate payment for a plan the member is already on, and so a tap
      // on a *different* plan can offer switch-or-queue instead of just
      // starting a second payment.
      const active = subs.find((s) => s.gymId === id && s.status === 'active');
      setSubscribedPlanId(active?.planId ?? null);
      setActiveSub(active ? { planId: active.planId, endDate: active.endDate } : null);
    } catch (err) {
      setGym(null);
      setError(err instanceof Error ? err.message : 'Could not reach the backend.');
    }
  }, [id]);

  // Refetch on focus (not just on mount) so coming back from the MoMo
  // payment screen after a successful subscribe shows "Subscribed ✓" without
  // needing to leave and re-enter this gym's page.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // MoMo needs a phone number + a live approval on the member's handset, so
  // "Subscribe" now hands off to a dedicated payment screen instead of
  // completing in one tap the way the old instant-approve flow did.
  const goToPayment = (plan: Plan) => {
    if (!id) return;
    router.push({
      pathname: '/(user)/momo-payment',
      params: {
        gymId: id,
        planId: plan.id,
        planName: plan.name,
        price: String(plan.price),
        period: plan.period,
      },
    });
  };

  const handleQueue = async (plan: Plan) => {
    if (!id) return;
    try {
      await apiQueuePlan(id, plan.id);
      const untilDate = activeSub ? new Date(activeSub.endDate).toLocaleDateString() : 'your current plan ends';
      Alert.alert('Queued', `We'll prompt you to pay for ${plan.name} when your current plan ends on ${untilDate}.`);
    } catch (err: any) {
      Alert.alert('Could not queue plan', err?.message ?? 'Please try again.');
    }
  };

  const handleSubscribe = (plan: Plan) => {
    if (!id) return;

    // No active plan at this gym (or it's already expired) — nothing to
    // conflict with, go straight to payment like before.
    if (!activeSub) {
      goToPayment(plan);
      return;
    }

    const currentPlanName = gymPlans.find((p) => p.id === activeSub.planId)?.name ?? 'current';
    const untilDate = new Date(activeSub.endDate).toLocaleDateString();

    Alert.alert(
      'Already subscribed',
      `You're currently on the ${currentPlanName} plan, active until ${untilDate}.`,
      [
        { text: 'Cancel and switch now', onPress: () => goToPayment(plan) },
        { text: 'Queue for later', onPress: () => handleQueue(plan) },
        { text: 'Not now', style: 'cancel' },
      ]
    );
  };

  if (gym === undefined) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.signal} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <ErrorState message={error} onRetry={load} />
      </View>
    );
  }

  if (!gym) {
    return (
      <View style={styles.center}>
        <Text style={type.body}>Gym not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: spacing.xl }}>
      <Pressable onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={20} color={colors.ink} />
      </Pressable>

      <View style={[styles.hero, { backgroundColor: gym.color }]} />

      <View style={styles.header}>
        <Text style={type.h1}>{gym.name}</Text>
        <Text style={[type.body, { color: colors.steel, marginTop: 2 }]}>{gym.location}</Text>
        <View style={styles.tagsRow}>
          {gym.tags.map((t) => (
            <Badge key={t} label={t} tone="neutral" />
          ))}
          <Badge label={gym.rating != null ? `★ ${gym.rating.toFixed(1)}` : '★ New'} tone="ink" />
        </View>
        <Text style={[type.body, { marginTop: spacing.md }]}>{gym.description}</Text>
      </View>

      <View style={styles.plansHeader}>
        <Text style={type.eyebrow}>Membership plans</Text>
      </View>

      <View style={{ paddingHorizontal: spacing.lg }}>
        {gymPlans.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            actionLabel={subscribedPlanId === plan.id ? 'Subscribed ✓' : 'Subscribe'}
            onSubscribe={() => handleSubscribe(plan)}
          />
        ))}
        {gymPlans.length === 0 && <Text style={[type.body, { color: colors.steel }]}>No plans available yet.</Text>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.concrete },
  backBtn: {
    position: 'absolute',
    top: spacing.xl,
    left: spacing.lg,
    zIndex: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: spacing.sm,
  },
  hero: { height: 140 },
  header: { padding: spacing.lg },
  tagsRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm, flexWrap: 'wrap' },
  plansHeader: { paddingHorizontal: spacing.lg, marginTop: spacing.sm, marginBottom: spacing.sm },
});
