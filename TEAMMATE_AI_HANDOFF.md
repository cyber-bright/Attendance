# GymConnect — Handoff prompt for teammate's AI assistant

Paste everything below into your AI assistant so it has full context on what was done today (integration audit + fixes across the whole stack) before you compare notes or continue work.

---

## Prompt starts here

You're picking up work on **GymConnect**, a gym-discovery and membership app: an Expo/React Native frontend (`app/`, `api/`, `context/`, `components/`, `hooks/`) backed by three separate Spring Boot microservices — `auth-service` (port 8081), `gym-service` (port 8082), and `membership-service` (port 8083) — sharing one Postgres database (`gymconnect`) split into `auth_schema`, `gym_schema`, and `membership_schema`. All three services trust JWTs issued by auth-service via a shared HMAC secret (`jwt.secret` in each `application.properties`/`application.properties.example`).

A teammate ran an integration audit and fix pass today. Read this whole summary before touching anything — it explains what was broken, what was fixed, what's unverified, and what's still open.

### Starting state (before today)

- `auth-service` and `gym-service` were genuinely working: real signup/login/JWT issuance, real gym CRUD with ownership checks, a working shared-secret trust chain between services.
- `membership-service` **already existed** in git history (commits "Initial backend setup: membership service + database schema" and "final membership service implementation") but had never been correctly wired to the frontend contract, and had several bugs that would have made it unusable even if started:
  - **`pom.xml` was missing `spring-boot-starter-security` and the JWT (`io.jsonwebtoken`) dependencies entirely**, even though nothing in the code depended on them yet. Because `spring-boot-starter-security` wasn't even present, and no custom `SecurityFilterChain` existed, the service would have used Spring's default auto-config security (HTTP Basic auth with a random password printed to the console at boot) — meaning **every single endpoint, including "public" ones, would have returned 401** regardless of any `Authorization: Bearer <token>` header sent by the app.
  - `application.properties` had no `jwt.secret` / `jwt.expiration` at all.
  - `PlanRequestDTO` expected a `durationDays` field the frontend never sends (it sends `{name, price, period, perks}`), so creating a plan always tried to insert `NULL` into a `NOT NULL` `duration_days` column — a guaranteed SQL failure on every "create plan" action.
  - `SubscriptionRequestDTO` expected a client-supplied `memberId` (no server-side identity check, and the frontend never sends one) — subscribing would always store `memberId = null`.
  - Subscribing also called `plan.getDurationDays()` directly, which would NPE since durationDays was always null from the bug above.
  - Missing endpoints the frontend actually calls: `PUT /api/plans/{planId}`, `DELETE /api/plans/{planId}`, `GET /api/plans/{planId}`, `GET /api/subscriptions/me`, `GET /api/gyms/{gymId}/subscribers`.
  - Response field names didn't match the frontend's `Plan`/`Subscription` TypeScript types: backend had `memberId`/`startDate`, frontend needs `userId`/`userName`/`startedOn`; backend had no `period`/`perks` fields on plans at all.
  - `pom.xml` also had a stray space in `<groupId>com.gymconnect </groupId>` (trailing whitespace inside the tag).
- `auth-service` had no `/api/auth/me` endpoint, even though the frontend's `AuthContext` calls it on every app launch to restore a logged-in session — so sessions never survived an app restart (users were silently logged out every time they reopened the app).
- Two owner screens (`app/(owner)/plans.tsx`, `app/(owner)/subscribers.tsx`) resolved "my gym" via `user?.gymId ?? 'g1'` — but `AuthUser` never actually has a `gymId` (auth-service has no concept of gyms), so this always fell back to the hardcoded mock gym id `'g1'`, meaning these two screens could never show real data even once membership-service worked.
- The owner dashboard (`app/(owner)/dashboard.tsx`) showed hardcoded mock plans/subscriptions even for a real gym (this was acknowledged in a code comment).
- The member-side Memberships screen (`app/(user)/memberships.tsx`) looked up gym/plan names from `mockData` only, so real subscriptions (with real UUIDs) would never match and would silently render nothing.
- Gym search (`?q=` query param sent by the Discover screen) was accepted by `gym-service` but completely ignored server-side (`findAll()` regardless of query) — search did nothing.
- `.env.example` referenced `EXPO_PUBLIC_API_URL`, but `api/config.ts` actually reads `EXPO_PUBLIC_HOST` — the example was just wrong.

### What was fixed today

**`auth-service`:**
- Added `fullName` as a JWT claim (`JwtUtil.generateToken` signature changed to take `fullName`; call sites in `AuthService.register`/`login` updated).
- Added `JwtAuthFilter` (new file, mirrors `gym-service`'s) so auth-service can verify its own tokens for protected routes.
- Updated `SecurityConfig`: only `/api/auth/register` and `/api/auth/login` are `permitAll` now; everything else (i.e. `/me`) requires a valid JWT.
- Added `MeResponse` DTO (id, fullName, email, role — no token field).
- Added `AuthService.me(userId)` and `GET /api/auth/me` in `AuthController`, so session restore on app launch now actually works.

**`gym-service`:**
- `GymRepository`: added `findByNameContainingIgnoreCaseOrLocationContainingIgnoreCaseOrFacilitiesContainingIgnoreCase`.
- `GymService`: added `searchGyms(query)`.
- `GymController`: `GET /api/gyms` now accepts `?q=` and actually filters.

**`membership-service` (the bulk of the work):**
- `pom.xml`: added `spring-boot-starter-security`, `spring-security-test`, and the three `io.jsonwebtoken` (`jjwt-api`/`jjwt-impl`/`jjwt-jackson`) dependencies at version `0.12.6` (matching the other two services). Fixed the stray-space `groupId`.
- `application.properties`: added `jwt.secret` (must match auth-service/gym-service exactly — same literal value: `gymconnect-super-secret-key-change-this-but-keep-it-long-enough-for-hs256`) and `jwt.expiration=86400000`.
- Added a whole new `security` package: `JwtUtil.java` and `JwtAuthFilter.java`, mirroring gym-service's pattern exactly (extract userId/role from the bearer token, verify with the shared HMAC key). `JwtUtil` here also has `extractFullName(token)`.
- Added `config/SecurityConfig.java`: plan listing (`GET /api/gyms/*/plans`, `GET /api/plans/*`) is public; creating/updating/deleting plans and listing a gym's subscribers require `ROLE_OWNER`; subscribing requires `ROLE_MEMBER`; everything else falls back to "any authenticated user".
- `Plan` entity: added `period` (String, "month"/"year") and `perks` (String, comma-joined — same convention as `gym_schema.gyms.facilities`) fields.
- `PlanRequestDTO`: replaced `durationDays` with `period` (String) + `perks` (List\<String\>) — now matches exactly what the frontend's `PlanInput` sends.
- `PlanResponseDTO`: added `period` and `perks` (List\<String\>) fields.
- `PlanServiceImpl`: rewritten — `createPlan` now derives `durationDays` server-side from `period` (month=30, year=365) instead of expecting it from the client (fixes the NOT NULL crash); added `getPlanById`, `updatePlan`, `deletePlan`; perks are joined/split from the comma-separated DB column.
- `PlanController`: rewritten with explicit full paths (no class-level `@RequestMapping`) so it can serve both `/api/gyms/{gymId}/plans` and `/api/plans/{planId}`. Added the missing `GET /api/plans/{planId}`, `PUT /api/plans/{planId}`, `DELETE /api/plans/{planId}`.
- `Subscription` entity: added `memberName` (denormalized from the JWT's `fullName` claim at subscribe time, so the owner's subscriber list can render a name without a cross-service call back to auth-service per row).
- `SubscriptionRequestDTO`: removed the client-supplied `memberId` field — now just `{planId, gymId}`, matching what the app actually sends. Member identity now always comes from the caller's JWT, not the request body.
- `SubscriptionResponseDTO`: renamed fields to match the frontend's `Subscription` type exactly — `memberId` → `userId`, added `userName`, `startDate` → `startedOn`.
- `SubscriptionRepository`: added `findByMemberId` and `findByGymId` (previously it had zero query methods and the service layer did `findAll()` + in-memory filtering).
- `SubscriptionServiceImpl`: rewritten — `createSubscription` now takes `(memberId, memberName, request)` derived from the JWT, defaults `durationDays` to 30 if a plan is somehow missing it, and sets status straight to `ACTIVE` (there's no payment-approval UI anywhere in the app, so `PENDING` would have made the owner dashboard's "active members" always show 0 with no way to change it). Added `getSubscriptionsByGym`. Status enum values are mapped to the frontend's lowercase vocabulary (`ACTIVE`→`active`, `PENDING`→`pending`, `CANCELLED`/`EXPIRED`→`cancelled`, since the frontend's TS union has no `expired`).
- `SubscriptionController`: rewritten — `POST /api/subscriptions` now derives `memberId`/`memberName` from the `Authentication`/JWT instead of trusting the request body; added `GET /api/subscriptions/me` (used by the member's Memberships screen) and `GET /api/gyms/{gymId}/subscribers` (used by the owner's Subscribers screen — this endpoint didn't exist at all before). Kept the old `GET /api/subscriptions/member/{memberId}` for backward compatibility.
- `PaymentController`/`PaymentService`/`Payment` entity were left untouched — the frontend has no `api/payments.ts` and never calls these, so they're out of scope (schema support already existed, just unused by the UI).

**Database (`database/init.sql`):**
- `membership_schema.plans`: added `period VARCHAR(10) NOT NULL DEFAULT 'month' CHECK (period IN ('month','year'))` and `perks TEXT`.
- `membership_schema.subscriptions`: added `member_name VARCHAR(150)`; widened the `status` CHECK constraint to include `'PENDING'` (the Java entity's enum already had it, the DB constraint didn't, which would have thrown a SQL error the moment anything tried to persist a PENDING subscription).
- **Important:** `ddl-auto=validate` is used by all three services, meaning they expect these columns to already exist — they will NOT auto-create them. Anyone with an existing local Postgres DB from before today needs to either drop/recreate the `gymconnect` database and re-run the full `init.sql`, or manually `ALTER TABLE` to add the three new columns.

**Frontend:**
- `api/config.ts`: removed the stale "`/me` not built yet on backend" comment (it's built now); added `ENDPOINTS.memberships.plan(planId)` for the new single-plan GET.
- `api/memberships.ts`: added `apiGetPlan(planId)`.
- New file `hooks/useMyGym.ts`: the *correct* way to resolve "the signed-in owner's gym" — calls `apiListGyms()` and finds the one where `ownerId === user.id`. This replaces the broken `user?.gymId ?? 'g1'` pattern.
- `app/(owner)/plans.tsx` and `app/(owner)/subscribers.tsx`: now use `useMyGym()` instead of the fake `'g1'` fallback. `subscribers.tsx` also now resolves plan names via `apiGetPlan` per unique `planId` in the subscriber list instead of looking them up in `mockData` (which would never match real UUIDs).
- `app/(owner)/dashboard.tsx`: refactored to use `useMyGym()`, and now fetches real plans (`apiListPlans`) and real subscribers (`apiGetGymSubscribers`) for the owned gym instead of hardcoded `mockData` — falls back to mock data only if the request fails, same as other screens.
- `app/(user)/memberships.tsx`: now fetches the member's real subscriptions, then resolves each unique gym/plan referenced by them via `apiGetGym`/`apiGetPlan` (cached in a lookup map), instead of matching against `mockData` (which never matched real UUIDs and silently hid every real subscription row via the `if (!gym || !plan) return null` guard).
- `context/AuthContext.tsx`: removed the unused/misleading `gymId?: string` field from `AuthUser` (it was never actually populated by anything and encouraged the `user?.gymId` bug pattern above).
- `.env.example`: fixed to reference `EXPO_PUBLIC_HOST` (matching `api/config.ts`) instead of the nonexistent `EXPO_PUBLIC_API_URL`.

### Known limitations / what's NOT verified

- **None of this was actually compiled or run.** The environment used to make these changes had no Java/Maven/Postgres available (no root access, network locked to an allowlist that blocked Maven Central, Adoptium, npm registry, GitHub, etc.), so every fix above is the result of careful manual/static code reading — matching field names, endpoint paths, security rules, and Jackson serialization behavior by hand — not a live test. **Please actually build and run all three services plus the app and click through the full flow**: signup as owner → create gym → create plan → signup as member → discover → subscribe → check owner's Subscribers tab and dashboard stats → check member's Memberships tab.
- Plan/subscriber endpoints in `membership-service` check the caller's *role* (`OWNER`/`MEMBER`) but do **not** verify the caller actually owns the specific `gymId` in the URL — any logged-in owner could currently create a plan or view subscribers for a gym they don't own. This matches an existing shortcut already present elsewhere in the codebase (no ownership check across services), flagged here as a known gap rather than fixed, to keep the change scope contained.
- Old JWTs issued before today's `fullName`-claim change won't have that claim — anyone with a currently-valid session should log out and back in, or `memberName` on new subscriptions will come through as `null`.
- `Payment` entities/endpoints exist in the DB and in `membership-service` but are entirely unused by the frontend — left as-is.

### Suggested next steps for you

1. Rebuild your local Postgres schema from the updated `init.sql` (or ALTER the three new columns in manually) before starting any service.
2. Run all three services locally and confirm they boot without errors — this is the first real test since none of today's Java changes have been compiled yet.
3. Run through the full owner + member flow described above and compare against what actually renders.
4. If you find compile errors, they're most likely in `membership-service` (the largest change set) — check `PlanServiceImpl`, `SubscriptionServiceImpl`, `PlanController`, `SubscriptionController` first.
5. Decide whether the missing cross-service ownership check (noted above) is worth closing before this is considered "done."

---

## Prompt ends here
