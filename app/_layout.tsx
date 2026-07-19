import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue';
import { AuthProvider } from '../context/AuthContext';
import { colors } from '../constants/theme';
import { ensureNotificationPermission } from '../lib/localNotifications';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    BebasNeue_400Regular,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  // Asked once per app run, before login even — permission dialogs are
  // jarring mid-flow (e.g. right as a payment resolves), so get it out of
  // the way at launch instead. Denying it just means banners silently don't
  // fire; the in-app notification screens work either way.
  useEffect(() => {
    ensureNotificationPermission();
  }, []);

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.concrete } }} />
    </AuthProvider>
  );
}
