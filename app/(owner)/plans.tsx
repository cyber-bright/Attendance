import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius } from '../../constants/theme';
import { Plan } from '../../data/mockData';
import { apiListPlans, apiDeletePlan } from '../../api/memberships';
import { useMyGym } from '../../hooks/useMyGym';
import PlanCard from '../../components/PlanCard';
import ErrorState from '../../components/ErrorState';

export default function OwnerPlans() {
  const { gym, isLoading: isGymLoading } = useMyGym();
  const gymId = gym?.id;
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!gymId) return;
    setError(null);
    try {
      const data = await apiListPlans(gymId);
      setPlans(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach the membership service.');
    }
  }, [gymId]);

  useEffect(() => {
    if (isGymLoading) return;
    if (!gymId) {
      setPlans([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    load().finally(() => setIsLoading(false));
  }, [gymId, isGymLoading, load]);

  // Reload on every focus (not just gymId change) so coming back from the
  // create/edit form always reflects what was actually saved.
  useFocusEffect(
    useCallback(() => {
      if (gymId) load();
    }, [gymId, load])
  );

  const removePlan = async (id: string) => {
    // Only removed from local state after the server confirms the delete —
    // the previous optimistic-remove-then-swallow-failure approach could leave
    // the UI permanently out of sync with the backend with no visible error.
    try {
      await apiDeletePlan(id);
      setPlans((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      Alert.alert('Could not remove plan', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={type.eyebrow}>Manage</Text>
          <Text style={type.h1}>Plans</Text>
        </View>
        <Pressable
          style={styles.addBtn}
          onPress={() => gymId && router.push({ pathname: '/(owner)/plan-form', params: { gymId } })}
        >
          <Ionicons name="add" size={22} color={colors.surface} />
        </Pressable>
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.signal} style={{ marginTop: spacing.xl }} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <FlatList
          data={plans}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: spacing.xl }}
          renderItem={({ item }) => (
            <View>
              <Pressable onPress={() => router.push({ pathname: '/(owner)/plan-form', params: { planId: item.id } })}>
                <PlanCard plan={item} />
              </Pressable>
              <Pressable onPress={() => removePlan(item.id)} style={styles.removeRow}>
                <Ionicons name="trash-outline" size={16} color={colors.steel} />
                <Text style={[type.caption, { color: colors.steel, marginLeft: spacing.xs }]}>Remove plan</Text>
              </Pressable>
            </View>
          )}
          ListEmptyComponent={<Text style={[type.body, { color: colors.steel }]}>No plans yet — tap + to add one.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete, padding: spacing.lg, paddingTop: spacing.xl },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  addBtn: { backgroundColor: colors.ink, width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  removeRow: { flexDirection: 'row', alignItems: 'center', marginTop: -spacing.sm, marginBottom: spacing.md, marginLeft: spacing.xs },
});
