import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius } from '../../constants/theme';
import { apiGetPlan, apiCreatePlan, apiUpdatePlan } from '../../api/memberships';
import Input from '../../components/Input';
import Button from '../../components/Button';

// Real create/edit form for a plan — the "+" button on the Plans screen used
// to call apiCreatePlan with a hardcoded { name: 'New Plan', price: 100,
// period: 'month' } every single time with no input from the owner at all.
// That's why every plan looked identical regardless of gym; it wasn't a
// frontend/backend wiring problem, there was just never a form here.
export default function PlanForm() {
  const { gymId, planId } = useLocalSearchParams<{ gymId?: string; planId?: string }>();
  const isEditing = !!planId;

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [period, setPeriod] = useState<'month' | 'year'>('month');
  const [perksInput, setPerksInput] = useState('');
  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!planId) return;
    (async () => {
      try {
        const plan = await apiGetPlan(planId);
        setName(plan.name);
        setPrice(String(plan.price));
        setPeriod(plan.period);
        setPerksInput(plan.perks.join(', '));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load this plan.');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [planId]);

  const handleSave = async () => {
    const trimmedName = name.trim();
    const parsedPrice = Number(price);

    if (!trimmedName) {
      setError('Plan name is required.');
      return;
    }
    if (!price || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setError('Enter a valid price greater than 0.');
      return;
    }

    setError(null);
    setIsSaving(true);
    const perks = perksInput.split(',').map((p) => p.trim()).filter(Boolean);

    try {
      if (isEditing && planId) {
        await apiUpdatePlan(planId, { name: trimmedName, price: parsedPrice, period, perks });
      } else if (gymId) {
        await apiCreatePlan(gymId, { name: trimmedName, price: parsedPrice, period, perks });
      }
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this plan. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.signal} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl }}>
      <Pressable onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={20} color={colors.ink} />
      </Pressable>

      <Text style={type.eyebrow}>{isEditing ? 'Update' : 'Create'}</Text>
      <Text style={[type.h1, { marginBottom: spacing.lg }]}>{isEditing ? 'Edit plan' : 'New plan'}</Text>

      <Input label="Plan name" value={name} onChangeText={setName} placeholder="Pro Lifter" />
      <Input
        label="Price (GH₵)"
        value={price}
        onChangeText={setPrice}
        placeholder="120"
        keyboardType="numeric"
      />

      <Text style={styles.label}>Billing period</Text>
      <View style={styles.periodRow}>
        {(['month', 'year'] as const).map((p) => (
          <Pressable
            key={p}
            onPress={() => setPeriod(p)}
            style={[styles.periodBtn, period === p && styles.periodBtnActive]}
          >
            <Text style={[type.bodyMedium, period === p && { color: colors.surface }]}>
              {p === 'month' ? 'Monthly' : 'Yearly'}
            </Text>
          </Pressable>
        ))}
      </View>

      <Input
        label="Perks (comma separated)"
        value={perksInput}
        onChangeText={setPerksInput}
        placeholder="24/7 access, Personal locker"
      />

      {error && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={16} color={colors.danger} />
          <Text style={[type.caption, { color: colors.danger, marginLeft: spacing.xs, flex: 1 }]}>{error}</Text>
        </View>
      )}

      <Button
        label={isEditing ? 'Save changes' : 'Create plan'}
        onPress={handleSave}
        loading={isSaving}
        style={{ marginTop: spacing.md }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.concrete },
  backBtn: { backgroundColor: colors.surface, borderRadius: radius.pill, padding: spacing.sm, alignSelf: 'flex-start', marginBottom: spacing.md },
  label: { ...type.eyebrow, color: colors.steel, marginBottom: spacing.sm },
  periodRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  periodBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.steelLight,
    backgroundColor: colors.surface,
  },
  periodBtnActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FCE9E9',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
});
