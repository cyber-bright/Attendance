import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/Input';
import Button from '../../components/Button';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { login, isLoading, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const handleLogin = async () => {
    clearError();
    if (!email.trim() || !EMAIL_RE.test(email.trim())) {
      setFieldError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setFieldError('Enter your password.');
      return;
    }
    setFieldError(null);

    const ok = await login(email.trim(), password);
    if (ok) {
      // Route based on the account's real stored role (app/index.tsx handles this).
      router.replace('/');
    }
  };

  const shownError = fieldError ?? error;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <View style={styles.stripe} />
      <Text style={styles.brand}>GYMCONNECT</Text>
      <Text style={[type.body, { color: colors.steel, marginBottom: spacing.lg }]}>
        Log in to find a gym or manage yours.
      </Text>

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
        placeholder="••••••••"
        secureTextEntry
      />

      {shownError && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={16} color={colors.danger} />
          <Text style={[type.caption, { color: colors.danger, marginLeft: spacing.xs, flex: 1 }]}>{shownError}</Text>
        </View>
      )}

      <Button label="Log in" onPress={handleLogin} loading={isLoading} style={{ marginTop: spacing.sm }} />

      <View style={styles.footer}>
        <Text style={type.body}>New to GymConnect? </Text>
        <Link href="/(auth)/signup" style={styles.link}>Create an account</Link>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete, padding: spacing.lg, justifyContent: 'center' },
  stripe: { position: 'absolute', top: 0, left: 0, right: 0, height: 6, backgroundColor: colors.signal },
  brand: { ...type.hero, color: colors.ink, marginBottom: spacing.xs },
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
