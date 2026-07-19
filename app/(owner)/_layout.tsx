import { useEffect, useRef } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Tabs, Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { apiListMyGyms } from '../../api/gyms';
import { loadOwnerNotificationEvents } from '../../lib/ownerNotifications';
import { fireBanner } from '../../lib/localNotifications';

// Owner side has no moment like the member's "payment just resolved" to hook
// a banner onto — new subscribers/payments happen on someone else's device.
// The best available substitute without a real backend push trigger: once at
// launch, diff the gym's events against whatever was newest last time this
// owner opened the app, and banner-notify for anything new since then.
const LAST_CHECKED_KEY_PREFIX = 'owner_notif_last_checked_';

async function checkForNewOwnerEvents(gymId: string) {
  const key = LAST_CHECKED_KEY_PREFIX + gymId;
  const events = await loadOwnerNotificationEvents(gymId);
  const lastChecked = await SecureStore.getItemAsync(key).catch(() => null);

  if (lastChecked) {
    const since = new Date(lastChecked).getTime();
    const newOnes = events.filter((e) => new Date(e.date).getTime() > since);
    if (newOnes.length === 1) {
      await fireBanner(newOnes[0].title, newOnes[0].subtitle);
    } else if (newOnes.length > 1) {
      await fireBanner('New updates', `You have ${newOnes.length} new updates for your gym.`);
    }
  }
  // First-ever check (lastChecked is null) intentionally fires nothing —
  // otherwise installing the app on a gym with existing history would dump
  // every past subscriber/payment as a "new" banner all at once.

  const newest = events[0]?.date ?? new Date().toISOString();
  await SecureStore.setItemAsync(key, newest).catch(() => {});
}

export default function OwnerTabsLayout() {
  const { user, isRestoring } = useAuth();
  const hasCheckedNotifications = useRef(false);

  useEffect(() => {
    if (!user || user.role !== 'owner' || hasCheckedNotifications.current) return;
    hasCheckedNotifications.current = true;

    (async () => {
      try {
        const gyms = await apiListMyGyms();
        const gym = gyms[0];
        if (gym) await checkForNewOwnerEvents(gym.id);
      } catch {
        // Not critical enough to interrupt app launch over.
      }
    })();
  }, [user]);

  // Without this, a deep link (or web back/forward) straight into a route
  // under (owner)/ rendered the screen tree with user === null instead of
  // bouncing to login — the only thing standing between an unauthenticated
  // visitor and this tab group used to be app/index.tsx's one-time redirect,
  // which a direct URL never passes through.
  if (isRestoring) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.concrete }}>
        <ActivityIndicator color={colors.signal} />
      </View>
    );
  }
  if (!user) return <Redirect href="/(auth)/login" />;
  if (user.role !== 'owner') return <Redirect href="/(user)/discover" />;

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
        name="dashboard"
        options={{ title: 'Dashboard', tabBarIcon: ({ color, size }) => <Ionicons name="business" size={size} color={color} /> }}
      />
      <Tabs.Screen
        name="plans"
        options={{ title: 'Plans', tabBarIcon: ({ color, size }) => <Ionicons name="pricetags" size={size} color={color} /> }}
      />
      <Tabs.Screen
        name="subscribers"
        options={{ title: 'Subscribers', tabBarIcon: ({ color, size }) => <Ionicons name="people" size={size} color={color} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} /> }}
      />
      <Tabs.Screen name="edit-gym" options={{ href: null }} />
      <Tabs.Screen name="plan-form" options={{ href: null }} />
      <Tabs.Screen name="payouts" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="help" options={{ href: null }} />
    </Tabs>
  );
}
