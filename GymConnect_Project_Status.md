# GymConnect — Full Project Status

For CodeQuest 2026, Group 77. This is the complete picture — what the app is, everything that's been built, what's solid, what's not, and how to pick it up.

## What the app is

A gym-discovery and membership platform: gym owners list their gym and membership plans, members browse and subscribe. Two account types, `OWNER` and `MEMBER`, sharing one login system.

**Architecture**: three independent Spring Boot services, each with its own slice of one shared Postgres database (separate schemas, not separate databases):
- `auth-service` (port 8081, `auth_schema`) — registration, login, JWT issuance, session restore.
- `gym-service` (port 8082, `gym_schema`) — gym profiles: create, browse, search, edit, deactivate.
- `membership-service` (port 8083, `membership_schema`) — plans, subscriptions, and payments.

All three trust JWTs issued by auth-service via one shared signing secret — a request to any of them carries the same token, and each service independently verifies it and reads the caller's id/role off it.

**Frontend**: Expo (React Native + TypeScript) with two navigation stacks — `(owner)` and `(user)` — routed to based on the logged-in account's role.

## How we got here (before today)

A teammate's earlier session got `auth-service` and `gym-service` genuinely working end to end — real signup/login/JWT, gym CRUD with ownership checks, a working shared-secret trust chain between services. `membership-service` existed in the repo but had never actually been wired to what the frontend expected: wrong field names, missing endpoints, a security dependency that was present in the codebase but not actually configured (which would have made every request 401 if started), and gym search being silently ignored server-side. A prior AI-assisted pass fixed the wiring — matched field names, added the missing endpoints, replaced a hardcoded fake gym id (`'g1'`) that owner screens were falling back to, and got real data flowing into the dashboard/memberships screens instead of hardcoded demo content. That pass was never actually compiled or run, though — it was done blind, by careful code reading only.

## What I did today

Took it from "wired together but unverified, with known rough edges" to "reviewed for real bugs and security holes, fixed, and now being tested locally for the first time."

### Found and fixed real security bugs
- **IDOR**: any logged-in user could read *anyone else's* subscription history via an endpoint with no ownership check. Removed — the one legitimate use case (a member's own subscriptions) already had its own properly-scoped endpoint.
- **Wrong-gym bug**: subscribing trusted a gym id sent from the phone instead of deriving it from the plan being subscribed to — a subscription could get recorded against the wrong gym. Now always derived server-side from the plan, and rejected if inconsistent.
- **No real ownership enforcement**: the backend only checked "is this caller an OWNER," never "does this OWNER actually own *this* gym" — meaning any owner account could edit another owner's plans or view their subscriber list. Closed with a genuine cross-service check (membership-service now asks gym-service who owns a gym before allowing anything gym-scoped).
- **A second, previously-unknown IDOR**: found while fixing the above — the old payment endpoint trusted a client-supplied member id with zero verification, plus duplicated (and bypassed) the real subscription logic. Removed.

### Turned an incomplete feature into a working one
Payments existed in the database and had a controller, but the frontend never called it and what existed was broken. Replaced it with an automatic flow: subscribing now creates a real payment record server-side, with proper endpoints to view your own payment history (member) or a gym's payment history (owner, ownership-checked).

### Fixed real bugs beyond security
- Owner dashboard was computing "monthly revenue" by adding a yearly plan's full price instead of dividing by 12.
- Gym-service had no delete/deactivate endpoint at all, despite being referenced elsewhere.
- Frontend had no login-wall on owner/member screens — a direct link while logged out just broke instead of redirecting.
- Every screen silently fell back to fake demo data when the backend was unreachable, with no indication anything failed — now shows a real error and a retry button.
- A handful of smaller things: a crash on the web build from a storage API with no web implementation, an un-awaited logout call, a duplicate network request on the search screen, a corrupted config value in gym-service.

### Started actually running it (today, for the first time)
- Fixed a Spring Security startup warning (an unused default login being auto-generated).
- Got Expo Go working against the local backend from a phone (LAN IP + firewall + env config).
- Worked through normal first-run friction: an Expo/React version mismatch, and an npm dependency conflict — both resolved.

## Current condition, honestly

**Backend**: all three services have the fixes above in place. Every change was traced by hand against every call site it touches (I don't have Java/Postgres available where I work, so nothing has been compiled by me — that's now happening on your/my dev machine instead, which is where we are right now).

**Frontend**: fixes are in place; first real device test (Expo Go) is in progress as of today, working through normal setup friction rather than app bugs.

**Not yet done**: a full click-through of the actual user flow (signup → create gym → create plan → subscribe → check dashboard and subscriber list) hasn't been completed yet. That's the next concrete milestone — once that works end to end, the "should work" fixes above become "confirmed working."

## Known gaps / things to flag for the team

- No payment history screen in the UI yet (backend fully supports it — just needs a screen).
- The security fixes (member can't create a gym, owner can't touch another owner's gym, etc.) haven't been clicked through live yet — the logic is in place, just unverified by an actual test.
- CORS is not configured on any of the three services. Doesn't matter for Expo Go (native apps aren't subject to CORS), but testing the web build (`npm run web`) will likely fail until that's added.
- There's a batch of older uncommitted changes sitting in the repo from before today (visible via `git status`) — worth committing in stages so today's work is reviewable as its own diff instead of blended in.
- One DTO reuses the same validation for create and update, so a couple of fields aren't strictly required on partial updates the way they are on create — low risk, the app always sends both anyway.

## How to run it

1. `psql -d GymConnect -f database/init.sql` (Postgres, once).
2. Copy each service's `application.properties.example` → `application.properties`, keep `jwt.secret` identical across all three.
3. Start gym-service (8082) and auth-service (8081) first, then membership-service (8083) — it makes calls to gym-service.
4. Frontend: `npm install --legacy-peer-deps`, set `EXPO_PUBLIC_HOST` in `.env` to your machine's LAN IP, `npm run start`, scan with Expo Go.

## Suggested next steps for whoever picks this up

1. Finish the end-to-end click-through (signup both roles, create gym, create plan, subscribe, check dashboard/subscribers/memberships all show correct real data).
2. Specifically try the security-rejection cases live: a MEMBER account hitting gym/plan creation, one OWNER trying to touch another OWNER's gym.
3. Decide whether a payment history screen is worth adding before presenting.
4. Commit the outstanding working-tree changes in reviewable chunks.
