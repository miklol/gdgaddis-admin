# Admin authentication and security plan

**Status:** proposal; no new auth provider is active because of this document.

## 1. Current identity flows

- Organisers sign in with Firebase Auth and Google sign-in. The `admins` collection is the current allowlist.
- Speakers do not use Firebase Auth. The app issues single-use emailed sign-in links and manages speaker sessions itself.
- Other emailed actions use signed URLs for speaker confirmation/thanks, volunteer confirmation/join/opt-out, and showcase confirmation.
- Signed-link HMAC keys are purpose-specific. Existing links in mailboxes may remain in use after a deploy or domain change.

See the repository's `PM.md` and `src/lib/portalAuth.ts` for current behavior. A planned auth library must not be treated as installed merely because an auth URL environment helper exists.

## 2. Decision options

### Option A: Cloudflare Access OTP for organisers

Use Access One-time PIN and an allowlist/policy for the small organizer group. This avoids Google sign-in and can protect the admin perimeter. Validate how the Access identity reaches the application, how API routes are protected, local development, logging, and emergency access.

Access is a perimeter control; it does not automatically implement speaker-owned data permissions inside the application.

### Option B: Better Auth for application-owned accounts

Use Better Auth with D1 and email magic links if the app needs persistent application sessions, speaker ownership, and role-based workflows. This is the leading candidate for the portal, subject to a Cloudflare Workers/D1 compatibility spike.

The spike must test required schema/migrations, cookie/session handling, email delivery, expiration, replay, revocation, rate limits, Workers runtime behavior, and server-side authorization. Do not build a parallel custom auth system to fill gaps until this evaluation is complete.

### Google OAuth

Google OAuth is optional and off by default. It introduces a dependency on Google identity even if the app and database move to Cloudflare. If organizers explicitly choose it, sign-in proves identity only; an explicit role/allowlist is still required. Never grant admin based on the email domain alone.

## 3. Existing configuration and domain handling

The current `src/lib/authBaseUrl.ts` helper resolves `BETTER_AUTH_URL`, falling back to `NEXT_PUBLIC_SITE_URL` during transition. It requires an absolute HTTP(S) origin without a path and requires HTTPS in production. This supports environment-based URLs; it does not configure or install Better Auth.

For Cloudflare:

- Use the exact deployed HTTPS origin for each environment. Cloudflare does not automatically inject the assigned `workers.dev` hostname as an app environment variable.
- Set the origin in deployment configuration after the first deployment; keep local and preview origins separate from production.
- Do not set a future Cloudflare production origin on the legacy live app before cutover, because speaker emails may be generated with the wrong host.
- Keep canonical metadata origin, auth origin, legacy link origin, and redirect destination conceptually separate. A single `SITE_URL` should not silently control all four.
- If Google OAuth is approved, register the exact redirect URI per environment and remove old callbacks only after cutover is verified.

## 4. Authorization model requirements

- Define explicit roles and actions before migration. Current admin role granularity is limited; do not assume hidden UI elements constitute permission checks.
- Enforce authorization in every server action, route handler, and data access function.
- Speaker APIs must scope records to the verified account/session and prevent guessing another speaker's ID.
- Admin routes must verify an explicit organizer role server-side, including mutation routes and direct API requests.
- Public endpoints return allowlisted response fields only. Never return private notes, email, internal IDs, Drive links, auth tokens, or unannounced decisions.
- Require confirmation and audit context for destructive or outbound-email actions.
- Revoke sessions immediately after role removal or suspected compromise; define session maximum age and key rotation procedure.

## 5. Email-link and signed-link safeguards

- One-time sign-in links must be random, single-use, short-lived, and stored as a hash or through the auth library's secure mechanism.
- Avoid account enumeration: requests for unknown and known speaker emails should return equivalent responses.
- Rate-limit per address and per source; do not log raw link tokens, cookies, or full URLs.
- Preserve the current three HMAC keys for legacy signed links until the old links expire or are deliberately invalidated with owner approval.
- Keep legacy confirm/opt-out endpoints available during the overlap, or provide a tested compatibility route. Do not redirect signed tokens through a route that changes query strings or consumes links on email-scanner GET requests.
- Keep email sends explicit and idempotent; log provider message IDs/status only, not the full personal message body.

## 6. Minimum security test matrix

| Test | Expected result |
|---|---|
| Anonymous request to admin page or mutation | Denied/redirected; no private data returned |
| Authenticated speaker requests another speaker's record | Denied without disclosing whether the record exists |
| Signed-in user without organizer role calls admin API directly | Denied server-side |
| Expired, replayed, malformed, or already-used sign-in token | Rejected; no session issued |
| Removed organizer reuses existing session | Denied within the documented revocation behavior |
| Public form sends invalid/oversize payload or exceeds limit | Rejected with explicit safe error; no record/email side effect |
| Client spoofs `Origin` or missing origin | Server validation/rate limits still apply; CORS is not treated as auth |
| Unauthorized upload or forged MIME type | Rejected; no object stored |
| Logs are reviewed after sign-in and proposal flows | No raw tokens, secrets, private emails, or full submission body |
| Preview is deployed with production secrets/data binding | Configuration check fails or deployment is blocked |

## 7. Secret inventory for migration

Handle these as names/categories only; values must never be copied into docs or source:

- Firebase Admin SDK credentials and Firebase client configuration;
- organizer Auth/OAuth configuration if retained;
- speaker, volunteer, and showcase HMAC signing secrets;
- Resend API key and verified sender configuration;
- Better Auth secret and any OAuth client secret, if selected;
- Turnstile secret, if selected;
- Cloudflare deployment token and D1/R2 binding access.

Create separate preview and production secrets. Revoke Firebase credentials only after legacy access and rollback are retired.
