# GDG Addis admin migration plan

**Status:** planning draft  
**Prepared:** 4 December 2026  
**Scope:** the admin, speaker portal, form endpoints, signed-link pages, and public read-only APIs in `gdgaddis-admin`

## 1. Goals

- Rebrand the back office from GDG Sydney to GDG Addis and remove stale domain, copy, email, event, and analytics assumptions.
- Replace Firebase Hosting/App Hosting, Firestore, Firebase Auth, and Firebase Storage with a Cloudflare-oriented architecture where the compatibility and data gates pass.
- Preserve organiser workflows, speaker-owned data, signed links in already-sent emails, event records, and privacy/security guarantees.
- Keep photos in Cloudflare R2 and store document links, not document files, for presenter/team documents held in Google Drive.
- Keep transactional email reliable while minimizing simultaneous vendor and framework changes.

## 2. Current baseline

| Area | Current state | Migration concern |
|---|---|---|
| Application | Next.js 15 App Router, React, Tailwind CSS 4 | Runtime compatibility on Cloudflare is not assumed. Current Cloudflare docs recommend vinext but label it beta. |
| Hosting | Firebase App Hosting; current production deploy is attached to a GitHub branch | Build and deployment ownership must be re-established in Cloudflare CI before cutover. |
| Database | Firestore through Firebase Admin SDK; some client SDK use remains | D1 is relational SQLite. Model and query migration is substantive; Firestore rules do not automatically become D1 authorization. |
| Organizer login | Firebase Auth Google sign-in; allowlisted `admins` records | Google OAuth is a Google dependency. Decide whether it is explicitly acceptable or use Access OTP/app-owned email auth. |
| Speaker portal | App-owned, single-use email links and cookie sessions, stored in Firestore | Preserve account ownership behavior; force fresh sessions after cutover; keep old email links valid during transition. |
| Images | Firebase Storage objects referenced by database records | Inventory, classify, copy approved photos to R2, and rewrite references. |
| Email | Resend for proposals, decisions, invites, and sign-in links | Keep the sender/provider initially to isolate migration risk; secrets and sender-domain verification remain operational prerequisites. |
| Signed URLs | HMAC-signed document IDs with three purpose-specific secrets | Keep existing secrets and old routes through the overlap period; rotation can invalidate messages already sent. |
| External services | Bevy/Humanitix and Google Analytics/identity references in existing workflows | Review each as an explicit dependency; replacing hosting does not replace event or ticketing systems. |

Use the repository's [`PM.md`](../PM.md) as the current route, schema, and flow inventory. Confirm production state before export; counts or descriptions in source documentation can become stale.

## 3. Proposed target

- **Hosting/runtime:** Cloudflare Workers for the dynamic admin/API, with a compatibility gate for the current Next.js application. Evaluate Cloudflare's documented vinext path, including beta status and project-specific unsupported APIs. If it is not acceptable, choose another maintained runtime path or scope a deliberate admin rebuild; do not silently rewrite.
- **Database:** D1 for structured application data, with reviewed schema migrations, indexes, constraints, and authorization checks.
- **Auth:** Cloudflare Access OTP is the simplest organizer-perimeter candidate for a small allowlisted team and avoids Google sign-in. Better Auth with D1 and email links is a candidate for app-owned speaker identity/session/roles. Prove Better Auth compatibility and email flows before adoption.
- **Photos:** R2 for speaker/profile/team/event photo bytes. D1 stores object keys and visibility metadata.
- **Documents:** Google Drive remains the external document host by explicit requirement. Store Drive URLs and minimal metadata; Drive sharing settings control access.
- **Email:** retain Resend initially. Send from a verified Addis sender identity after cutover; do not change provider during the database migration.
- **Public forms/API:** keep a single validation and filing path for browser forms, speaker portal, and AI-agent proposals. Enforce schema validation, rate limits, idempotency, origin checks where relevant, and explicit error reporting.

## 4. Phases

### Phase A - Ownership, data cleanup, and inventory

- Confirm owners for Cloudflare, Firebase, email sender, Drive folders, and any domain or OAuth clients.
- Review the cleanup items in `PM.md` before export. Decide whether event-specific historical records (for example 2026 gifts, credits, and job-board data) should be deleted, archived, or migrated.
- Produce a collection/storage inventory using read-only credentials. Record field classification, approximate record counts, object counts/bytes, retention requirements, and existing indexes.
- Map every route and background/script workflow that reads or writes Firebase, including server actions, API handlers, portal auth, public APIs, emails, and migrations.
- Record which old hostnames and signed links must remain usable, and for how long.

**Exit:** owners and retention decisions recorded; complete inventory; no secrets or raw exports in the repository.

### Phase B - Cloudflare runtime/auth spike

- Run the current Cloudflare Next.js compatibility tooling against this app in a disposable branch/worktree. Do not deploy it to production.
- Test one representative server-rendered admin route, route handler, server action, cookie/session flow, email send, R2 upload, and D1 transaction.
- Compare Access OTP and Better Auth for organizer protection; test speaker magic links separately.
- Check dependencies and Node-specific APIs, image optimization, scheduled/background work, `next.config` redirects/rewrites, and environment/binding access.
- Record what works, required code changes, missing features, and a tested way back to the existing Firebase deployment.

**Exit:** approved runtime and auth strategy with no unresolved critical compatibility/security issue.

### Phase C - Data model and service boundaries

- Design a normalized D1 schema from the migration inventory, not from assumptions or a one-table JSON dump.
- Separate public projections from private records and secrets. Define roles, speaker ownership checks, and transaction boundaries.
- Add versioned D1 migrations, test fixtures, and import code that is idempotent and reports discrepancies without printing personal values.
- Define R2 bucket policy, object key format, upload validation, public/private photo handling, and cleanup policy.
- Implement API/data access paths behind narrow modules so routes do not directly couple to Firestore-specific types.

**Exit:** schema and security review approved; migrations run against disposable D1; importer is repeatable.

### Phase D - Auth, emails, and link continuity

- Implement the approved login method and role allowlist. Fresh login is required after cutover; do not import old sessions or one-time tokens.
- Ensure sign-in success never grants organizer privilege by itself. Provision roles explicitly.
- Keep email-link behavior usable for speakers, including expiry, replay prevention, one-per-minute/hour limits, and generic responses that avoid account enumeration.
- Preserve existing HMAC secrets and legacy confirmation endpoints while old emails remain actionable; document the final expiry/retirement date.
- Verify new email URLs use environment-configured origins, not Sydney hostname literals. Test full links in the deployed preview host.

**Exit:** auth, role-denial, session revocation, email delivery, link expiry, and legacy-link overlap tests pass.

### Phase E - Data/media rehearsal and staging

- Export source data read-only; separately inventory Firebase Storage objects.
- Import synthetic and then protected production snapshots into isolated staging, copying only approved images to R2.
- Reconcile record counts, relations, statuses, opt-outs, event associations, public API projections, and image checksums.
- Run all core user journeys: proposal, review, acceptance/rejection, speaker confirmation, portal profile edit, volunteer signup/invite/opt-out, public API reads, and photo update.
- Load-test event-day admin and public API reads/writes. Test D1 overload behavior, backups, restore, alerting, and failure recovery.

**Exit:** owner-approved reconciliation, restore drill, complete end-to-end pass, and agreed latency/error objectives.

### Phase F - Controlled cutover and stabilization

- Freeze writes, take a final export and timestamp, import final deltas, reconcile, then enable writes on the new service.
- Deploy to isolated Cloudflare production resources with confirmed origins and server secrets.
- Keep Firebase services available read-only or narrowly available for rollback and old signed links during an agreed window.
- Monitor errors, auth failures, email bounce rate, D1 query/overload metrics, R2 failures, and billing.
- Retire Firebase only after all writes are reconciled, old links are accounted for, required retention is met, and rollback is closed.

**Exit:** no production workflow depends on Firebase; data disposition, ownership, and rollback closure are recorded.

## 5. Migration rules

1. Do not use the Firebase emulators as a substitute for source backups; do not point preview at production data.
2. Do not dual-write production records without a tested reconciliation strategy.
3. Keep all existing HMAC signing keys stable until links that depend on them are expired or intentionally invalidated.
4. Preserve source identifiers where links, external references, and relationships depend on them; document any remapping.
5. Translate Firestore security rules into explicit server-side authorization and D1 query constraints; D1 itself does not enforce the old rules.
6. Never migrate credentials, passwords, session cookies, or one-time auth tokens. Re-authenticate users.
7. Keep preview and production databases, R2 buckets, email keys, auth secrets, and origins separate.
8. Use dry-run and rollback support for scripts; confirm exact targets before destructive operations.

## 6. Definition of done

- The admin and speaker portal are rebranded and work on the approved runtime.
- The database and media are on the approved Cloudflare services with verified restore procedures.
- Organizer and speaker flows have tested authentication, authorization, privacy, and recovery.
- Public APIs expose only approved fields; every write path validates and authorizes server-side.
- Transactional email and old signed links behave as documented during the transition.
- Firebase is retired only after the rollback period and data retention/deletion sign-off.
