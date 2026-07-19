import React from 'react';
import { View, Text, StyleSheet, Linking, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius, shadow } from '../constants/theme';

// Static content shared by (owner)/help.tsx and (user)/help.tsx — there's no
// backend support-ticket system, so this is intentionally just contact info
// and a short FAQ rather than pretending there's a live help desk behind it.
export default function HelpContent() {
  return (
    <View>
      <Pressable style={[styles.card, shadow.card]} onPress={() => Linking.openURL('mailto:support@gymconnect.app')}>
        <Ionicons name="mail-outline" size={20} color={colors.ink} />
        <View style={{ marginLeft: spacing.md, flex: 1 }}>
          <Text style={type.bodyMedium}>Email support</Text>
          <Text style={[type.caption, { color: colors.steel }]}>support@gymconnect.app</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.steel} />
      </Pressable>

      <Text style={[type.eyebrow, { marginTop: spacing.lg, marginBottom: spacing.sm }]}>FAQ</Text>

      <FaqItem
        q="How do I subscribe to a gym?"
        a="Go to Discover, open a gym, and tap Subscribe on the plan you want."
      />
      <FaqItem
        q="Can I have more than one gym membership at once?"
        a="Yes — every active subscription shows up under Memberships."
      />
      <FaqItem
        q="I'm an owner — how do members find my gym?"
        a="Create a gym profile and at least one plan under Plans. Your gym only appears in Discover while it's marked active."
      />
      <FaqItem
        q="How is monthly revenue calculated?"
        a="Active subscribers' plan prices, normalized to a monthly figure — a yearly plan counts as 1/12th of its price per month."
      />
    </View>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <View style={styles.faqItem}>
      <Text style={type.bodyMedium}>{q}</Text>
      <Text style={[type.body, { color: colors.steel, marginTop: 4 }]}>{a}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  faqItem: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
});
