# Firestore-to-D1 data migration

**Status:** design inventory; final schema depends on production export and retention approval.

## 1. Source and handling rules

- Firestore is currently read and written through the Firebase Admin SDK; client SDK use also exists in the app and must be inventoried before removal.
- Firebase Storage holds images referenced by application records.
- Never run imports against production until a named operator has confirmed the account, database, collection scope, and dry-run report.
- Store exports and manifests in restricted encrypted storage, not Git, issues, chat, or an unencrypted development folder.
- Do not export or migrate passwords, auth sessions, email-link tokens, or short-lived one-time sign-in requests.
- Use synthetic data for routine local work. The admin's documented `dev:emulated` flow exists because ordinary local development may read production.

## 2. Candidate data mapping

This mapping is intentionally conceptual. Do not create the final schema until types, indexes, optional fields, and live query patterns have been verified against current data.

| Firestore collections / records | Candidate D1 tables | Notes and invariants |
|---|---|---|
| `events` | `events` | Preserve public ID, event type, name, timezone, start/end, ticket details, and open/close state. Add indexes for current admin filters. |
| `eventPrivate` | `event_private` | Keep ticket/access-code and invite URLs separate from public event records and API projections. |
| `settings/site` | `site_settings` | Review each setting; do not carry old site URLs or Firebase bucket URLs forward. |
| `speakers` | `speakers` or `people` + `speaker_profiles` | Preserve `emailNormalised` matching behavior and prior public slugs; protect email and contact data. |
| `talks` | `talks`, `talk_speakers` | Keep a talk independent from a person; preserve event association, lead/co-speaker order, and proposal linkage. |
| `submissions`, `meetupProposals` | `proposals` with proposal kind/event linkage, or separate typed tables | Preserve status, source, reviewer notes, timestamps, email-send state, confirm-by dates, and accepted talk link. Do not add email deduplication that changes current behavior without approval. |
| `volunteerProfiles` | `volunteer_profiles` | Preserve pool opt-in/opt-out, organiser role, and person reuse semantics. Review sensitive fields and retention. |
| `volunteers` | `event_volunteers` | Keep event signup separate from the global profile. Preserve event ID, status, assigned shift/area, consent, invite/confirmation state. |
| `showcase` | `showcase_entries` | Decide whether the Builder Showcase remains part of the Addis product before migrating old entries. |
| `schedule` | `schedule_slots` | Preserve event association and talk relationship; validate time zone and event ordering. |
| `sponsors`, `partners` | `sponsors`, `partners` or shared `organizations` | Public API should expose explicit projections only. |
| `admins` | `users`, `user_roles` or Access allowlist metadata | Do not grant roles based only on an email claim. Track who granted/changed admin access. |
| `savedTalks` | `saved_talks` | Restrict by verified speaker identity/email according to the final auth model; preserve the limit and owner relationship. |
| `portalSignInLinks`, `portalSignInRequests`, `portalSessions` | Do not migrate; recreate using selected auth library | Force users to request fresh links. Set expiry/cleanup policies on new auth records. |
| `meetupProposalRequests` | `rate_limit_buckets` or Cloudflare rate-limit service | Hash or otherwise minimize identifiers; choose expiration and atomicity carefully. |
| `feedback`, `creditRequests`, `speakerGifts`, `jobSeekers`, `jobListings` | Migrate only if owner approves and purpose remains | These may be event-specific or sensitive. Apply cleanup/retention decisions before any export. |
| Firebase Storage objects | R2 objects + `media` metadata | Keep stable references, content type, size, visibility, owner, checksum, and migration status. Do not copy unknown/private files by default. |

## 3. Referential and behavior checks

- Preserve records where a signed email link refers to a document ID. The HMAC signs document identifiers; changing IDs or secrets can strand already-sent links.
- Preserve multiple proposals per person; the current product permits this.
- Preserve the distinction between a speaker profile and a talk, and between a volunteer profile and an event signup.
- Keep public API projections free of email addresses, internal IDs, reviewer notes, signed URLs, and private status.
- Preserve source semantics such as `source: api`, `webmcp`, `speaker-portal`, or `organiser` where they drive admin labels or audit context.
- Preserve event time zones, `availableMonths` values, opt-out flags, and "email sent" state; these affect real user workflows.
- Use explicit uniqueness constraints only after duplicate and shared-email cases have been reviewed.

## 4. Export/import process

### Before export

1. Confirm data owner, purpose, legal/retention basis, data categories, and allowed destination region/settings.
2. Decide which historical/event-specific collections will be deleted or archived instead of migrated.
3. Inventory collections, document counts, indexes, nested objects, image references, and field shapes.
4. Prepare a read-only export account and a separate import account with least privilege.
5. Create a protected export manifest containing collection counts and object inventory metadata, not record contents.

### Rehearsal

1. Export a dated source snapshot; checksum and restrict it.
2. Transform records using a version-controlled script; keep personal values out of logs.
3. Load into a disposable D1 database using batched writes and foreign-key validation.
4. Validate IDs, counts, required fields, relation integrity, permitted statuses, and query behavior.
5. Copy approved images to a disposable R2 bucket; compare checksums and verify references/rendering.
6. Re-run the import to prove idempotency, or confirm that it safely refuses a duplicate run.
7. Restore the D1 database and object set in a clean environment to prove backup usability.

### Production

1. Announce and enforce a write freeze for submissions and admin changes.
2. Take a final export with cutoff timestamp; do not enable new writes before import and reconciliation complete.
3. Import approved records and images; preserve an immutable copy of the export through the rollback window.
4. Produce a reconciliation report with source/destination counts, missing references, duplicate resolutions, omitted records, and image checksums.
5. Have the data owner approve the report and sample records before opening the new admin.
6. Record the cutoff, migration script version, destination IDs, operator, and sign-off.

## 5. Reconciliation report template

For each entity, record:

| Entity | Source count | Imported | Intentionally omitted | Missing relations | Validation result |
|---|---:|---:|---:|---:|---|
| Example only | - | - | - | - | Not run |

Also record:

- export timestamp and cutoff timestamp;
- export and script checksums;
- duplicate identity decisions without exposing emails in the report;
- storage object count, byte totals, checksums, and failed copies;
- queries and user journeys used for validation;
- restore test result and approving data owner.

## 6. Rollback and retention

- The old Firestore/Storage system remains available read-only through the agreed rollback period.
- If rollback is needed after new writes, pause those writes and reconcile/replay them before reopening the old app. DNS rollback alone does not move new records back.
- Do not delete the source export until the owner confirms the retention policy and rollback period are complete.
- After successful migration, delete or archive source data according to the approved policy, then revoke Firebase service-account access and remove unused credentials.
