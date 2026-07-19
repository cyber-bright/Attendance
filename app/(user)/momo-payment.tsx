import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius, shadow } from '../../constants/theme';
import { apiRequestToPay, apiGetMomoStatus, isValidMomoPhone, describeMomoFailure } from '../../api/momo';
import { fireBanner } from '../../lib/localNotifications';

type Step = 'phone' | 'confirm' | 'processing' | 'success' | 'failure';

const POLL_INTERVAL_MS = 4000;
const TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes — matches the spec's polling window

export default function MomoPayment() {
  const { gymId, planId, planName, price, period } = useLocalSearchParams<{
    gymId: string;
    planId: string;
    planName: string;
    price: string;
    period: string;
  }>();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [failureMessage, setFailureMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pollHandle = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutHandle = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (pollHandle.current) clearInterval(pollHandle.current);
    if (timeoutHandle.current) clearTimeout(timeoutHandle.current);
    pollHandle.current = null;
    timeoutHandle.current = null;
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const handleContinue = () => {
    if (!isValidMomoPhone(phone)) {
      setPhoneError('Enter a valid MTN MoMo number, e.g. 024XXXXXXX.');
      return;
    }
    setPhoneError(null);
    setStep('confirm');
  };

  const startPolling = useCallback((refId: string) => {
    const startedAt = Date.now();

    const poll = async () => {
      try {
        const result = await apiGetMomoStatus(refId);
        if (result.status === 'SUCCESS') {
          clearTimers();
          setStep('success');
          fireBanner('Payment successful', `${priceLabel || 'Your payment'} for ${planName} went through.`);
          return;
        }
        if (result.status === 'FAILED') {
          clearTimers();
          const message = describeMomoFailure(result.reason);
          setFailureMessage(message);
          setStep('failure');
          fireBanner('Payment failed', message);
          return;
        }
        // Still PENDING — keep polling unless we've hit the timeout.
        if (Date.now() - startedAt >= TIMEOUT_MS) {
          clearTimers();
          setFailureMessage(
            'This is taking longer than expected. If you approved the prompt, check Payment history in a moment — otherwise please try again.'
          );
          setStep('failure');
        }
      } catch (err: any) {
        // A transient network error while polling shouldn't kill the flow —
        // let it keep trying until the overall timeout.
        if (Date.now() - startedAt >= TIMEOUT_MS) {
          clearTimers();
          setFailureMessage(err?.message ?? 'Could not confirm the payment. Please try again.');
          setStep('failure');
        }
      }
    };

    poll(); // check immediately, then on the interval
    pollHandle.current = setInterval(poll, POLL_INTERVAL_MS);
    timeoutHandle.current = setTimeout(() => {
      clearTimers();
      setFailureMessage(
        'This is taking longer than expected. If you approved the prompt, check Payment history in a moment — otherwise please try again.'
      );
      setStep('failure');
    }, TIMEOUT_MS);
  }, [clearTimers]);

  const handlePay = async () => {
    if (!planId) return;
    setIsSubmitting(true);
    try {
      const response = await apiRequestToPay({ planId, phone: phone.trim() });
      setReferenceId(response.referenceId);
      setStep('processing');
      startPolling(response.referenceId);
    } catch (err: any) {
      Alert.alert('Could not start payment', err?.message ?? 'Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetry = () => {
    clearTimers();
    setReferenceId(null);
    setFailureMessage(null);
    setStep('confirm');
  };

  const priceLabel = price ? `GHS ${price} / ${period === 'year' ? 'year' : 'month'}` : '';

  return (
    <View style={styles.container}>
      <Pressable onPress={() => router.back()} style={styles.backBtn} disabled={step === 'processing'}>
        <Ionicons name="arrow-back" size={20} color={step === 'processing' ? colors.steelLight : colors.ink} />
      </Pressable>

      <View style={styles.content}>
        {step === 'phone' && (
          <>
            <Text style={type.eyebrow}>Pay with MoMo</Text>
            <Text style={[type.h1, { marginTop: spacing.xs }]}>{planName}</Text>
            <Text style={[type.body, { color: colors.steel, marginTop: 2 }]}>{priceLabel}</Text>

            <Text style={[type.bodyMedium, { marginTop: spacing.xl, marginBottom: spacing.xs }]}>
              MTN MoMo phone number
            </Text>
            <TextInput
              value={phone}
              onChangeText={(v) => {
                setPhone(v);
                if (phoneError) setPhoneError(null);
              }}
              placeholder="024XXXXXXX"
              placeholderTextColor={colors.steelLight}
              keyboardType="phone-pad"
              style={[styles.input, phoneError && styles.inputError]}
            />
            {phoneError && <Text style={styles.errorText}>{phoneError}</Text>}

            <Pressable style={[styles.primaryBtn, { marginTop: spacing.xl }]} onPress={handleContinue}>
              <Text style={styles.primaryBtnText}>Continue</Text>
            </Pressable>
          </>
        )}

        {step === 'confirm' && (
          <>
            <Text style={type.eyebrow}>Confirm payment</Text>
            <View style={[styles.summaryCard, shadow.card]}>
              <View style={styles.summaryRow}>
                <Text style={[type.body, { color: colors.steel }]}>Plan</Text>
                <Text style={type.bodyMedium}>{planName}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[type.body, { color: colors.steel }]}>Amount</Text>
                <Text style={type.bodyMedium}>{priceLabel}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[type.body, { color: colors.steel }]}>MoMo number</Text>
                <Text style={type.bodyMedium}>{phone}</Text>
              </View>
            </View>

            <Text style={[type.caption, { color: colors.steel, marginTop: spacing.md }]}>
              You'll get a MoMo prompt on this phone to approve the payment.
            </Text>

            <Pressable
              style={[styles.primaryBtn, { marginTop: spacing.xl }, isSubmitting && styles.btnDisabled]}
              onPress={handlePay}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color={colors.surface} />
              ) : (
                <Text style={styles.primaryBtnText}>Pay {priceLabel}</Text>
              )}
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={() => setStep('phone')} disabled={isSubmitting}>
              <Text style={styles.secondaryBtnText}>Change number</Text>
            </Pressable>
          </>
        )}

        {step === 'processing' && (
          <View style={styles.centerBlock}>
            <ActivityIndicator size="large" color={colors.signal} />
            <Text style={[type.h2, { marginTop: spacing.lg, textAlign: 'center' }]}>Check your phone</Text>
            <Text style={[type.body, { color: colors.steel, marginTop: spacing.xs, textAlign: 'center' }]}>
              Approve the MoMo payment prompt sent to {phone}.
            </Text>
            <Text style={[type.caption, { color: colors.steel, marginTop: spacing.lg, textAlign: 'center' }]}>
              This can take up to 2 minutes.
            </Text>
          </View>
        )}

        {step === 'success' && (
          <View style={styles.centerBlock}>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark" size={40} color={colors.voltInk} />
            </View>
            <Text style={[type.h1, { marginTop: spacing.lg, textAlign: 'center' }]}>You're subscribed</Text>
            <Text style={[type.body, { color: colors.steel, marginTop: spacing.xs, textAlign: 'center' }]}>
              Your payment for {planName} was successful.
            </Text>
            <Pressable
              style={[styles.primaryBtn, { marginTop: spacing.xl, width: '100%' }]}
              onPress={() => router.replace(`/(user)/gym/${gymId}`)}
            >
              <Text style={styles.primaryBtnText}>Done</Text>
            </Pressable>
          </View>
        )}

        {step === 'failure' && (
          <View style={styles.centerBlock}>
            <View style={styles.failureIcon}>
              <Ionicons name="close" size={40} color={colors.surface} />
            </View>
            <Text style={[type.h1, { marginTop: spacing.lg, textAlign: 'center' }]}>Payment failed</Text>
            <Text style={[type.body, { color: colors.steel, marginTop: spacing.xs, textAlign: 'center' }]}>
              {failureMessage}
            </Text>
            <Pressable style={[styles.primaryBtn, { marginTop: spacing.xl, width: '100%' }]} onPress={handleRetry}>
              <Text style={styles.primaryBtnText}>Try again</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={() => router.back()}>
              <Text style={styles.secondaryBtnText}>Cancel</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete },
  backBtn: {
    position: 'absolute',
    top: spacing.xl,
    left: spacing.lg,
    zIndex: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: spacing.sm,
  },
  content: { flex: 1, padding: spacing.lg, paddingTop: spacing.xxl + spacing.lg, justifyContent: 'flex-start' },
  input: {
    borderWidth: 1,
    borderColor: colors.steelLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  inputError: { borderColor: colors.danger },
  errorText: { color: colors.danger, marginTop: spacing.xs, ...type.caption },
  primaryBtn: {
    backgroundColor: colors.signal,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: colors.surface, ...type.button },
  btnDisabled: { opacity: 0.6 },
  secondaryBtn: { marginTop: spacing.md, alignItems: 'center', paddingVertical: spacing.sm },
  secondaryBtnText: { color: colors.steel, ...type.bodyMedium },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  centerBlock: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.volt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  failureIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
