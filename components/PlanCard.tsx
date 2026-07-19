import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing, type, shadow } from '../constants/theme';
import { Plan } from '../data/mockData';
import Button from './Button';

type Props = {
  plan: Plan;
  onSubscribe?: () => void;
  actionLabel?: string;
};

export default function PlanCard({ plan, onSubscribe, actionLabel = 'Subscribe' }: Props) {
  return (
    <View style={[styles.card, shadow.card]}>
      <View style={styles.top}>
        <Text style={type.h2}>{plan.name}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>GH₵{plan.price}</Text>
          <Text style={[type.caption, { color: colors.steel }]}> /{plan.period}</Text>
        </View>
      </View>

      <View style={styles.perforation}>
        {Array.from({ length: 16 }).map((_, i) => (
          <View key={i} style={styles.dot} />
        ))}
      </View>

      <View style={styles.bottom}>
        {plan.perks.map((perk, i) => (
          <View key={`${i}-${perk}`} style={styles.perkRow}>
            <View style={styles.perkDot} />
            <Text style={type.body}>{perk}</Text>
          </View>
        ))}
        {onSubscribe && (
          <Button label={actionLabel} onPress={onSubscribe} style={{ marginTop: spacing.md }} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  top: { padding: spacing.md, paddingBottom: spacing.sm },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 4 },
  price: { ...type.h1, color: colors.signal },
  perforation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.steelLight },
  bottom: { padding: spacing.md, paddingTop: spacing.sm },
  perkRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs },
  perkDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.volt, marginRight: spacing.sm },
});
