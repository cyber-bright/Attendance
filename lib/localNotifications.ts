import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// LOCAL notifications only — no EAS project, no push token, no backend
// trigger. These fire from code already running on the device (a payment
// resolving, a launch-time check finding a due plan), not from a server
// pushing to a closed app. That's a deliberate scope choice: Expo Go on
// Android stopped supporting *remote* push as of SDK 53, but local
// notifications (including ones scheduled for later) still work fine there —
// see https://docs.expo.dev/versions/latest/sdk/notifications/.

// Foreground behavior: by default a notification fired while the app is open
// doesn't show a banner at all (older SDKs called this "shouldShowAlert"; the
// current shape splits it into banner vs notification-list visibility). This
// makes payment-success/failure and queued-plan-due always show as an actual
// banner, matching how a normal app notification looks, even while the app
// is in the foreground.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let permissionRequested = false;

// Call once, early (see app/_layout.tsx). Safe to call more than once —
// guarded so it only actually prompts the user the first time per app run.
export async function ensureNotificationPermission(): Promise<boolean> {
  if (permissionRequested) return true;
  permissionRequested = true;

  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;

    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    // Notifications are a nice-to-have layer on top of the in-app
    // notification screens, which work regardless — never let a permission
    // API failure break app startup.
    return false;
  }
}

// Fires an on-device banner right now (trigger: null means "immediately",
// as opposed to scheduling one for a future date/time). Every call site
// wraps its own try/catch expectation into this function instead of
// repeating it — a banner failing to fire should never break the actual
// payment/subscription flow that triggered it.
export async function fireBanner(title: string, body: string, data?: Record<string, unknown>): Promise<void> {
  try {
    const granted = await ensureNotificationPermission();
    if (!granted) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: data ?? {},
        sound: Platform.OS === 'ios' ? 'default' : undefined,
      },
      trigger: null,
    });
  } catch {
    // Swallow — see fireBanner's doc comment above.
  }
}
