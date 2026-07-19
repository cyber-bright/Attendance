# GymConnect
GymConnect — Gym discovery and membership management system.  CodeQuest 2026, Group 77. Microservices architecture: Spring Boot,  PostgreSQL, Expo/TypeScript.

## MTN MoMo (Mobile Money) integration

Members pay for a plan by MoMo instead of the subscription being auto-approved. The flow, end to end:

1. Member taps **Subscribe** on a plan → app asks for their MoMo phone number → app shows a confirm screen with the real price (pulled from the plan, never typed by the user) → member taps **Pay**.
2. `membership-service` creates a `PENDING` subscription + `PENDING` payment, then calls MTN's Collections API `POST /collection/v1_0/requesttopay`. MTN responds `202 Accepted` immediately — this only means "request received," not "paid."
3. MTN pushes an approval prompt to the member's phone (sandbox has no such prompt — see **Testing without a real phone** below).
4. The app polls `GET /api/momo/status/{referenceId}` every 4 seconds, for up to 2 minutes. Once MTN's own status flips to `SUCCESSFUL` or `FAILED`, the subscription and payment update accordingly and polling stops.
5. Success → subscription becomes `ACTIVE`, member sees a confirmation screen. Failure → member sees a plain-language reason (insufficient funds, declined, expired, etc.) and a **Try again** button.

### Setup

All MoMo credentials live in environment variables — never in code, never committed. The root `.env` file is the canonical record of what these values are, but **Spring Boot does not read `.env` files on its own**, so you need to get them into the actual process environment before starting `membership-service`:

```
MOMO_SUBSCRIPTION_KEY=...
MOMO_API_USER=...
MOMO_API_KEY=...
MOMO_TARGET_ENVIRONMENT=sandbox
MOMO_BASE_URL=https://sandbox.momodeveloper.mtn.com
MOMO_CURRENCY=EUR
```

**cmd.exe**, from inside `membership-service/`, before running the app:
```
for /f "usebackq tokens=1,* delims==" %A in ("..\.env") do set %A=%B
mvn spring-boot:run
```

**PowerShell**:
```
Get-Content ..\.env | ForEach-Object { if ($_ -match '^([^#=]+)=(.*)$') { [System.Environment]::SetEnvironmentVariable($matches[1], $matches[2]) } }
mvn spring-boot:run
```

**IntelliJ**: Run Configuration → Environment Variables → paste the contents of `.env` (the "..." button next to the field accepts a `KEY=VALUE` list directly).

`membership-service/src/main/resources/application.properties.example` shows the exact property names (`momo.subscription-key`, `momo.api-user`, `momo.api-key`, `momo.target-environment`, `momo.base-url`, `momo.currency`) if you're setting up a fresh copy of `application.properties`.

### Moving to production

Everything that changes between sandbox and a real MTN production account is a config value, not code:
- `MOMO_TARGET_ENVIRONMENT` → your production target environment name
- `MOMO_BASE_URL` → MTN's production API host
- `MOMO_CURRENCY` → your local currency (sandbox only accepts `EUR`, regardless of the country you're building for)
- `MOMO_SUBSCRIPTION_KEY` / `MOMO_API_USER` / `MOMO_API_KEY` → your production credentials

No Java or TypeScript file needs to change.

### Testing without a real phone

MTN's sandbox has no real handset to approve a prompt on, so it fakes outcomes based on the phone number you send:

- Any Ghanaian-format MTN number (e.g. `0244123456`) that is **not** on MTN's published sandbox test-number list will always resolve to `SUCCESSFUL` after a few seconds — this is MTN's own documented sandbox behavior, not a workaround. Use this for the demo happy path: type any plausible MTN number and watch it succeed.
- MTN also publishes specific test numbers that deliberately return `FAILED`/`PENDING`/other outcomes, for testing error handling. See MTN's testing docs (momodeveloper.mtn.com → API Documentation → Testing) for the current list, since MTN can change these numbers without notice.
- The polling flow (`status: PENDING` → `SUCCESS`/`FAILED`) is unaffected by sandbox vs production — the only sandbox-specific quirk is that outcome depends on the phone number rather than a real approval.

### Security notes

- The RN app never sends an amount — `membership-service` always derives the charge from the plan's stored price, so a compromised or tampered client can't request a different amount.
- MoMo credentials are read only by `membership-service`; they never reach the Expo bundle (only `EXPO_PUBLIC_*` variables are exposed to client code, and none of the MoMo variables use that prefix).
- `GET /api/momo/status/{referenceId}` checks that the transaction belongs to the requesting member before returning anything — the same ownership-check pattern used everywhere else in the app.

### Already on a plan: switch now or queue for later

MoMo has no silent auto-charge — every payment needs a live PIN approval on the member's phone — so subscribing again while already on an active plan needs a decision from the member, not a background job:

1. Tapping **Subscribe** first checks the member's current plan at that gym (from data already being fetched for the page, no extra request). No active plan, or it's expired → straight to the MoMo payment screen, same as always.
2. An active, non-expired plan → a prompt: *"You're currently on the [Plan] plan, active until [date]"* with **Cancel and switch now**, **Queue for later**, or dismiss to stay put.
3. **Cancel and switch now** goes straight to payment for the new plan. The old plan is left untouched unless that payment actually succeeds — a failed or abandoned switch never touches the existing plan.
4. **Queue for later** calls `POST /api/gyms/{gymId}/subscriptions/queue-plan`, which stores the chosen plan against the member's current subscription row (`queued_plan_id` column). No payment happens yet.
5. Nothing auto-charges when the queued plan becomes due — there's no scheduled job, and MoMo wouldn't allow a silent charge anyway. Instead, the app checks once at launch (in `app/(user)/_layout.tsx`): it re-reads `GET /api/subscriptions/me`, which lazily flips any past-due `ACTIVE` row to `EXPIRED` on read (`SubscriptionServiceImpl.getSubscriptionsByMember`). A row that comes back expired with a `queuedPlanId` still on it means "this is due" — the app prompts **Pay now** / **Later**, and **Pay now** opens the same MoMo payment screen used everywhere else.
6. "Only one active plan per gym" is enforced server-side, not trusted from the app: on a successful MoMo payment, `MomoPaymentService` cancels any other `ACTIVE` subscription row for that member at that gym besides the one just activated. This one rule covers a plain resubscribe-after-expiry (nothing else is active, so it's a no-op) and a "cancel and switch" (exactly one other active row exists, and it gets cancelled) with the same code path.

If you're working from a database created before this feature, run this once (already included in `database/init.sql` for fresh installs):
```sql
ALTER TABLE membership_schema.subscriptions ADD COLUMN queued_plan_id UUID REFERENCES membership_schema.plans(id);
```

### Notifications: in-app list + on-device banners

Notifications (Profile → Notifications, both roles) are a read model over data the app already has — payments, subscriptions, subscribers — not a separate notifications backend. On top of that in-app list, real on-device banners fire using **local** `expo-notifications` (not remote push): configured in `lib/localNotifications.ts`, triggered right when the underlying event happens.

Before running the app after pulling this: **run `npx expo install expo-notifications`** (not `npm install`) — this picks the exact version matching this project's Expo SDK (54 → `expo-notifications ~0.32.x`) automatically instead of guessing a version by hand.

Local vs remote matters here: Expo Go on Android no longer supports *remote* push as of SDK 53, but local notifications — including ones fired from code already running on the device — still work fine in Expo Go. That's the entire reason this is built as local notifications rather than a push-token/backend-trigger system; it needs no EAS project, no device token storage, and no backend changes, and it still works for everyone on Expo Go.

What fires a banner:
- Member: MoMo payment succeeding or failing (`app/(user)/momo-payment.tsx`), and a queued plan becoming due at launch (`app/(user)/_layout.tsx`), alongside the existing in-app prompts for both.
- Owner: new subscribers and payments, checked once at launch (`app/(owner)/_layout.tsx`) by diffing against the newest event the owner saw last time (stored per-gym via `expo-secure-store`) — the first-ever check on a gym just seeds that marker rather than banner-flooding the gym's whole history.

What doesn't fire a banner (by design): the "plan expiring soon" reminder and the full in-app history are check-when-you-look, surfaced only in the Notifications screen itself — there's no backend cron to trigger them proactively without the app open.
