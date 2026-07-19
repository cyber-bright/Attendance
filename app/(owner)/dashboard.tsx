import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius, shadow } from '../../constants/theme';
import { Plan, Subscription } from '../../data/mockData';
import { useMyGym } from '../../hooks/useMyGym';
import { apiListPlans, apiGetGymSubscribers } from '../../api/memberships';
import Badge from '../../components/Badge';
import ErrorState from '../../components/ErrorState';

// A yearly plan's full price used to be added straight into "monthly revenue"
// with no normalization — one $300/year subscriber would inflate the monthly
// figure by $300 instead of the ~$25 it actually represents per month.
function monthlyEquivalent(plan: Plan | undefined): number {
  if (!plan) return 0;
  return plan.period === 'year' ? plan.price / 12 : plan.price;
}

export default function Dashboard() {
  const { gym, isLoading: isGymLoading, error: gymError, retry: retryGym } = useMyGym();
  const [gymPlans, setGymPlans] = useState<Plan[]>([]);
  const [gymSubs, setGymSubs] = useState<Subscription[]>([]);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  const loadStats = useCallback(async () => {
    if (!gym) return;
    setStatsError(null);
    setIsLoadingStats(true);
    try {
      const [p, s] = await Promise.all([apiListPlans(gym.id), apiGetGymSubscribers(gym.id)]);
      setGymPlans(p);
      setGymSubs(s);
    } catch (err) {
      setStatsError(err instanceof Error ? err.message : 'Could not load plans/subscribers.');
    } finally {
      setIsLoadingStats(false);
    }
  }, [gym]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (isGymLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.signal} />
      </View>
    );
  }

  if (gymError) {
    return (
      <View style={styles.center}>
        <ErrorState message={gymError} onRetry={retryGym} />
      </View>
    );
  }

  if (!gym) {
    return (
      <View style={styles.center}>
        <Text style={[type.h2, { marginBottom: spacing.sm }]}>No gym profile yet</Text>
        <Text style={[type.body, { color: colors.steel, textAlign: 'center', marginBottom: spacing.lg, paddingHorizontal: spacing.xl }]}>
          Create your gym profile so members can find you.
        </Text>
        <Pressable style={styles.editBtn} onPress={() => router.push('/(owner)/edit-gym')}>
          <Ionicons name="add-circle-outline" size={16} color={colors.ink} />
          <Text style={[type.bodyMedium, { marginLeft: spacing.xs }]}>Create gym profile</Text>
        </Pressable>
      </View>
    );
  }

  const activeSubs = gymSubs.filter((s) => s.status === 'active');
  const activeCount = activeSubs.length;
  const revenue = activeSubs.reduce(
    (sum, s) => sum + monthlyEquivalent(gymPlans.find((p) => p.id === s.planId)),
    0
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl }}>
      <Text style={type.eyebrow}>Owner dashboard</Text>
      <Text style={[type.h1, { marginBottom: spacing.lg }]}>{gym.name}</Text>

      {statsError ? (
        <ErrorState message={statsError} onRetry={loadStats} />
      ) : isLoadingStats ? (
        <ActivityIndicator color={colors.signal} style={{ marginBottom: spacing.lg }} />
      ) : (
        <View style={styles.statsRow}>
          <StatCard label="Active members" value={String(activeCount)} />
          <StatCard label="Monthly revenue" value={`GH₵${revenue.toFixed(0)}`} />
          <StatCard label="Plans" value={String(gymPlans.length)} />
        </View>
      )}

      <View style={[styles.card, shadow.card]}>
        <View style={[styles.stripe, { backgroundColor: gym.color }]} />
        <View style={{ flex: 1, padding: spacing.md }}>
          <View style={styles.titleRow}>
            <Text style={type.h2}>{gym.name}</Text>
            {!gym.isActive && <Badge label="Inactive" tone="ink" />}
          </View>
          <Text style={[type.body, { color: colors.steel }]}>{gym.location}</Text>
          <View style={styles.tagsRow}>
            {gym.tags.map((t) => (
              <Badge key={t} label={t} tone="neutral" />
            ))}
          </View>
          <Text style={[type.body, { marginTop: spacing.sm }]}>{gym.description}</Text>
          <Pressable style={styles.editBtn} onPress={() => router.push('/(owner)/edit-gym')}>
            <Ionicons name="create-outline" size={16} color={colors.ink} />
            <Text style={[type.bodyMedium, { marginLeft: spacing.xs }]}>Edit gym profile</Text>
          </Pressable>
        </View>
      </View>

      {!statsError && !isLoadingStats && (
        <>
          <Text style={[type.eyebrow, { marginTop: spacing.lg, marginBottom: spacing.sm }]}>Recent subscription activity</Text>
          {gymSubs.slice(0, 3).map((s) => (
            <View key={s.id} style={styles.activityRow}>
              <Text style={type.bodyMedium}>{s.userName}</Text>
              <Badge label={s.status} tone={s.status === 'active' ? 'volt' : s.status === 'pending' ? 'neutral' : 'ink'} />
            </View>
          ))}
          {gymSubs.length === 0 && (
            <Text style={[type.body, { color: colors.steel }]}>No subscribers yet.</Text>
          )}
        </>
      )}
    </ScrollView>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={[styles.statCard, shadow.card]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={[type.caption, { color: colors.steel }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.concrete, padding: spacing.lg },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  statCard: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
  statValue: { fontFamily: 'BebasNeue_400Regular', fontSize: 26, color: colors.signal },
  card: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  stripe: { width: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tagsRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm, flexWrap: 'wrap' },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.steelLight,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  activityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
});
