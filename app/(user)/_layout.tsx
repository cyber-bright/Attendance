import { useEffect, useRef } from 'react';
import { View, ActivityIndicator, Alert } from 'react-native';
import { Tabs, Redirect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { apiGetMySubscriptions, apiGetPlan } from '../../api/memberships';
import { fireBanner } from '../../lib/localNotifications';

export default function UserTabsLayout() {
  const { user, isRestoring } = useAuth();
  // Guards against firing more than once per app session (e.g. if this layout
  // re-renders) — not against missing a check across app restarts, which is
  // fine since the same lapsed-plan-with-a-queue will still be there next launch.
  const hasCheckedQueue = useRef(false);

  // "Queue for later" only defers payment — nothing charges the member
  // automatically when the queued plan becomes due (MoMo requires a live
  // PIN approval every time). This is the other half of that flow: once at
  // launch, check whether any of the member's plans lapsed with a queued
  // plan waiting behind it, and prompt them to pay for it now.
  useEffect(() => {
    if (!user || user.role !== 'user' || hasCheckedQueue.current) return;
    hasCheckedQueue.current = true;

    (async () => {
      try {
        const subs = await apiGetMySubscriptions();
        // 'cancelled' is what the backend maps EXPIRED to for the UI — see
        // SubscriptionServiceImpl.toUiStatus. A queuedPlanId surviving onto
        // a row in that state is exactly what signals "now due."
        const due = subs.find((s) => s.status === 'cancelled' && s.queuedPlanId);
        if (!due || !due.queuedPlanId) return;

        const plan = await apiGetPlan(due.queuedPlanId);
        fireBanner('Queued plan is due', `Pay now for ${plan.name} (GHS ${plan.price} / ${plan.period})?`);
        Alert.alert(
          'Queued plan is due',
          `Your plan at this gym ended. Pay now for ${plan.name} (GHS ${plan.price} / ${plan.period})?`,
          [
            {
              text: 'Pay now',
              onPress: () =>
                router.push({
                  pathname: '/(user)/momo-payment',
                  params: {
                    gymId: due.gymId,
                    planId: plan.id,
                    planName: plan.name,
                    price: String(plan.price),
                    period: plan.period,
                  },
                }),
            },
            { text: 'Later', style: 'cancel' },
          ]
        );
      } catch {
        // Not critical enough to interrupt app launch over — the member will
        // still see this the next time they open the gym's page, since the
        // queued flag isn't cleared until they actually act on it.
      }
    })();
  }, [user]);

  // Mirrors (owner)/_layout.tsx's guard — a deep link straight into a route
  // under (user)/ previously bypassed the login redirect entirely.
  if (isRestoring) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.concrete }}>
        <ActivityIndicator color={colors.signal} />
      </View>
    );
  }
  if (!user) return <Redirect href="/(auth)/login" />;
  if (user.role !== 'user') return <Redirect href="/(owner)/dashboard" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.signal,
        tabBarInactiveTintColor: colors.steel,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.steelLight },
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{ title: 'Discover', tabBarIcon: ({ color, size }) => <Ionicons name="search" size={size} color={color} /> }}
      />
      <Tabs.Screen
        name="memberships"
        options={{ title: 'Memberships', tabBarIcon: ({ color, size }) => <Ionicons name="card" size={size} color={color} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} /> }}
      />
      <Tabs.Screen name="gym/[id]" options={{ href: null }} />
      <Tabs.Screen name="momo-payment" options={{ href: null }} />
      <Tabs.Screen name="payment-history" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="help" options={{ href: null }} />
    </Tabs>
  );
}
