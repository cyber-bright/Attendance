import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius, shadow } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

export default function OwnerProfile() {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <View style={styles.container}>
      <Text style={type.eyebrow}>Account</Text>
      <Text style={[type.h1, { marginBottom: spacing.lg }]}>Profile</Text>

      <View style={[styles.card, shadow.card]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(user?.fullName ?? 'O').charAt(0)}</Text>
        </View>
        <Text style={[type.h2, { marginTop: spacing.sm }]}>{user?.fullName}</Text>
        <Text style={[type.body, { color: colors.steel }]}>{user?.email}</Text>
      </View>

      <MenuRow icon="business-outline" label="Gym profile settings" onPress={() => router.push('/(owner)/edit-gym')} />
      <MenuRow icon="card-outline" label="Payouts" onPress={() => router.push('/(owner)/payouts')} />
      <MenuRow icon="notifications-outline" label="Notifications" onPress={() => router.push('/(owner)/notifications')} />
      <MenuRow icon="help-circle-outline" label="Help & support" onPress={() => router.push('/(owner)/help')} />

      <Pressable style={styles.logout} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={18} color={colors.signal} />
        <Text style={[type.bodyMedium, { color: colors.signal, marginLeft: spacing.sm }]}>Log out</Text>
      </Pressable>
    </View>
  );
}

// Previously a bare Pressable with no onPress at all — looked tappable
// (chevron and all) but went nowhere, for any of the three rows.
function MenuRow({ icon, label, onPress }: { icon: any; label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.menuRow} onPress={onPress}>
      <Ionicons name={icon} size={20} color={colors.ink} />
      <Text style={[type.bodyMedium, { marginLeft: spacing.md, flex: 1 }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.steel} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete, padding: spacing.lg, paddingTop: spacing.xl },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', marginBottom: spacing.lg },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.volt, fontFamily: 'BebasNeue_400Regular', fontSize: 28 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.lg, padding: spacing.md },
});
