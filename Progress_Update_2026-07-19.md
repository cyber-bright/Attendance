# GymConnect — Progress Update (July 19, 2026)

## What I did today

Did a full security/quality pass on the app to get it demo-ready, then started actually testing it locally. Went through all three backend services (auth, gym, membership) and the frontend end to end.

### Bugs and security holes found and fixed
- **IDOR**: any logged-in user could previously read *any other user's* subscription history through `GET /api/subscriptions/member/{id}` — no ownership check at all. Removed that endpoint; the app only ever needed `/api/subscriptions/me`.
- **Wrong-gym bug**: subscribing trusted a `gymId` sent from the app instead of verifying it against the plan you were actually subscribing to. A subscription could end up recorded against the wrong gym. Fixed — the gym is now always derived from the plan, and the request is rejected if the client's gymId doesn't match.
- **Missing ownership checks**: an owner could previously create/edit plans or view another owner's subscriber list, since the backend only checked "are you an OWNER," not "do you own *this* gym." Fixed with a real cross-service check — membership-service now asks gym-service directly who owns a gym before allowing any of that.
- **Broken/vulnerable payment endpoint**: found a second undisclosed IDOR in the old `POST /api/payments` route (trusted a client-supplied member id, no check at all) plus duplicate logic that bypassed the subscription flow entirely. Removed it and replaced it with an automatic payment record created server-side the moment a subscription succeeds, with proper read-only endpoints for a member's own payments and an owner's gym payments.
- **Dashboard revenue was wrong**: yearly plans were being added into "monthly revenue" at full price instead of divided by 12.
- **Gym-service was missing a delete endpoint** despite being referenced elsewhere — added it (soft-delete, so it doesn't orphan plans/subscriptions that reference the gym).
- **Frontend had no route protection** — a direct link into an owner or member screen while logged out just rendered broken instead of redirecting to login. Fixed.
- **Every screen had a silent mock-data fallback** — if the backend was unreachable, screens quietly showed fake demo data with no indication anything was wrong. Replaced all of that with real error messages and a "Try again" button, so failures are now visible instead of hidden.
- Cleaned up smaller things: a SecureStore crash on web, an un-awaited logout call, a duplicate network request on the search screen, and a corrupted config value in gym-service that would've caused a confusing crash later.

### Got it running locally today
- Fixed a Spring Security startup warning (generated password log) — services didn't need Spring's default in-memory user setup since everything runs on JWT.
- Set up Expo Go on my phone against the local backend (LAN IP + firewall + `.env` config).
- Hit and resolved a couple of tooling snags: Expo/React version mismatch (`expo install --fix`) and an npm peer-dependency conflict (`--legacy-peer-deps`).

## Where things stand

All three backend services and the frontend have the fixes in place. I haven't finished a full end-to-end walkthrough yet (signup → create gym → create plan → subscribe → check dashboard/subscribers), so that's the next concrete step before we call this presentation-ready.

## What's left / open questions for you

- No dedicated payment history screen yet — the backend records and exposes payments, just no UI for it. Small addition if we want it for the demo.
- Haven't tested the negative/security cases live yet (member trying to create a gym, owner trying to touch another owner's gym, etc.) — logic is there, just needs a real click-through to confirm.
- There's a chunk of older uncommitted work sitting in the repo from before today (visible in `git status`) — worth committing in stages so today's changes are reviewable as their own diff.
- If you pull this and test on web (`npm run web`) instead of Expo Go, you may hit a CORS issue — none of the services have CORS configured yet since I've only tested via Expo Go so far.

## How to run it

1. Postgres: `psql -d GymConnect -f database/init.sql`
2. Copy each service's `application.properties.example` to `application.properties` (same `jwt.secret` in all three).
3. Start in order: gym-service (8082) and auth-service (8081) first, then membership-service (8083) — it calls gym-service.
4. Frontend: `npm install --legacy-peer-deps`, set `EXPO_PUBLIC_HOST` in `.env` to your LAN IP, `npm run start`, scan with Expo Go.
