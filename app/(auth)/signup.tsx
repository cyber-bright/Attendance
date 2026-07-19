import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius } from '../../constants/theme';
import { useAuth, Role } from '../../context/AuthContext';
import Input from '../../components/Input';
import Button from '../../components/Button';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Signup() {
  const { signup, isLoading, error, clearError } = useAuth();
  const [role, setRole] = useState<Role>('user');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const handleSignup = async () => {
    clearError();
    if (!name.trim()) {
      setFieldError('Enter your name.');
      return;
    }
    if (!email.trim() || !EMAIL_RE.test(email.trim())) {
      setFieldError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setFieldError('Password must be at least 8 characters.');
      return;
    }
    setFieldError(null);

    const ok = await signup(name.trim(), email.trim(), password, role);
    if (ok) {
      router.replace(role === 'owner' ? '/(owner)/dashboard' : '/(user)/discover');
    }
  };

  const shownError = fieldError ?? error;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <Text style={styles.brand}>Create account</Text>
      <Text style={[type.body, { color: colors.steel, marginBottom: spacing.lg }]}>
        Join as a member to find a gym, or as an owner to list yours.
      </Text>

      <View style={styles.toggle}>
        <ToggleOption label="I'm a member" active={role === 'user'} onPress={() => setRole('user')} />
        <ToggleOption label="I own a gym" active={role === 'owner'} onPress={() => setRole('owner')} />
      </View>

      <Input label="Full name" value={name} onChangeText={(v) => { setName(v); setFieldError(null); }} placeholder="Kwame Mensah" />
      <Input
        label="Email"
        value={email}
        onChangeText={(v) => { setEmail(v); setFieldError(null); }}
        placeholder="you@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <Input
        label="Password"
        value={password}
        onChangeText={(v) => { setPassword(v); setFieldError(null); }}
        placeholder="At least 8 characters"
        secureTextEntry
      />

      {shownError && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={16} color={colors.danger} />
          <Text style={[type.caption, { color: colors.danger, marginLeft: spacing.xs, flex: 1 }]}>{shownError}</Text>
        </View>
      )}

      <Button label="Create account" onPress={handleSignup} loading={isLoading} style={{ marginTop: spacing.sm }} />

      <View style={styles.footer}>
        <Text style={type.body}>Already have an account? </Text>
        <Link href="/(auth)/login" style={styles.link}>Log in</Link>
      </View>
    </KeyboardAvoidingView>
  );
}

function ToggleOption({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.toggleOption, active && styles.toggleOptionActive]}>
      <Text style={[type.bodyMedium, { color: active ? colors.surface : colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete, padding: spacing.lg, justifyContent: 'center' },
  brand: { ...type.h1, color: colors.ink, marginBottom: spacing.xs },
  toggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: 4,
    marginBottom: spacing.lg,
  },
  toggleOption: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.pill, alignItems: 'center' },
  toggleOptionActive: { backgroundColor: colors.ink },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FCE9E9',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  link: { ...type.bodyMedium, color: colors.signal },
});
