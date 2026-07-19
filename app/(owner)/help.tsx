import React from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius } from '../../constants/theme';
import HelpContent from '../../components/HelpContent';

export default function OwnerHelp() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl }}>
      <Pressable onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={20} color={colors.ink} />
      </Pressable>
      <Text style={type.eyebrow}>Account</Text>
      <Text style={[type.h1, { marginBottom: spacing.lg }]}>Help & support</Text>
      <HelpContent />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete },
  backBtn: { backgroundColor: colors.surface, borderRadius: radius.pill, padding: spacing.sm, alignSelf: 'flex-start', marginBottom: spacing.md },
});
