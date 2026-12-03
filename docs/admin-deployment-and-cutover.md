# Admin deployment and cutover runbook

Use only after the [admin migration plan](./gdg-addis-admin-migration-plan.md), data reconciliation, and security gates have passed. This is not authorization to change production DNS or Firebase resources.

## 1. Environment separation

Maintain local, preview/staging, and production environments with separate databases, buckets, auth secrets, email credentials, and origins.

| Setting/binding | Purpose and handling |
|---|---|
| `BETTER_AUTH_URL` | Current helper's preferred auth origin; set to the exact HTTPS origin in production. It is not proof Better Auth is installed. |
| `NEXT_PUBLIC_SITE_URL` | Existing canonical URL fallback during transition. Replace legacy Sydney values with the approved Addis origin at the cutover stage; do not expose secrets through `NEXT_PUBLIC_` variables. |
| `APP_ORIGIN` | Existing legacy redirect behavior is build-time/configuration sensitive. Review `next.config.ts` and redirect code before reusing it; do not accidentally redirect new preview or auth callbacks to Sydney. |
| `GDG_SITE_ORIGINS` | Existing CORS allowlist. Add only explicit public site origins; do not use CORS as an authorization system. |
| `BETTER_AUTH_SECRET` | New server-side secret only if Better Auth is selected; unique, high entropy, separate per environment. |
| `DB` | Example D1 binding name. Bind each Worker environment to its own D1 database and versioned schema. |
| `MEDIA` | Example R2 binding name. Separate preview/production buckets and control writes through authenticated server routes. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Keep Resend for initial cutover if approved; verify sender domain and use server-side secrets. |
| Signing secrets | Preserve existing HMAC values during legacy-link overlap; provision separate new keys only for new link formats if required. |
| Turnstile keys | Server secret stays server-side; site key may be public. Configure per environment if selected. |

The `workers.dev` name is not automatically exposed as an environment variable. After first deploy, set the exact origin in configuration. Do not commit `.env.local`, `.dev.vars`, secret exports, OAuth client secrets, or production data.

## 2. Pre-cutover checklist

- [ ] Confirm Cloudflare account, Worker, branch, environment, production owner, and rollback operator.
- [ ] Run the current compatibility/build/lint/test checks against the release commit; ensure tests actually ran.
- [ ] Run the app only against synthetic/emulated data for migration rehearsal.
- [ ] Confirm D1/R2 preview bindings cannot read or write production.
- [ ] Apply reviewed D1 migrations and verify backup/restore on a disposable database.
- [ ] Validate organizer role denial, speaker ownership boundaries, email-link expiry/replay, and sign-out.
- [ ] Verify public API projection and CORS from the approved Addis public-site origin.
- [ ] Verify every email URL, canonical metadata URL, and redirect points to the intended environment.
- [ ] Verify legacy signed URLs still resolve on the old service and old HMAC keys have not changed.
- [ ] Verify R2 photo upload, content type/size checks, visibility, and deletion path.
- [ ] Verify email sender authentication (SPF/DKIM/DMARC), deliverability, bounce handling, and rate limits.
- [ ] Confirm data owner sign-off, retention policy, import report, and write-freeze time.
- [ ] Confirm alerts for Worker errors, D1 overload/usage, R2 failures, email bounce, and account spend.

## 3. Cutover steps

1. Announce the change window and pause public submissions plus admin writes.
2. Take final Firestore and Storage inventory/export with a cutoff timestamp; restrict and checksum the export.
3. Import approved final deltas to production D1 and R2; do not copy auth sessions or one-time tokens.
4. Reconcile collection/table counts, relation integrity, statuses, private/public projections, object checksums, and deliberate omissions.
5. Deploy the approved admin/API build with production-only bindings and secrets.
6. Test login, role denial, proposal submission, organiser review, decision email, speaker confirmation, portal login, profile update, volunteer flow, public API, and image display.
7. Confirm the new environment uses the correct host and that the legacy host still supports old links.
8. Open writes only after the data owner approves reconciliation and smoke tests.
9. Monitor errors, latency, email delivery, D1 query/overload data, R2 access, and spend.
10. Keep the Firebase app read-only or otherwise safely available for the agreed rollback and old-link overlap period.

## 4. Rollback

1. Stop writes in the new service before routing users back.
2. Identify records and emails created after the cutover point.
3. Reconcile or replay those changes to the old source before reopening writes there.
4. Restore the previous deployment/routing and verify Google organizer login only if the legacy service remains the chosen rollback target.
5. Preserve exports, logs, and reports for incident review. Do not delete the only copy of user data.
6. Record the rollback reason and new cutover prerequisites.

DNS rollback does not roll database writes back. Do not promise zero data loss unless the tested migration strategy can account for every post-cutover write.

## 5. Routine operations and retirement

- Review auth failure rates, public form failures, email bounces, slow D1 queries, database overloads, Worker errors, and R2 errors on event days.
- Monthly, review Cloudflare billing, account members, role allowlists, session cleanup, backup freshness, retention/deletion tasks, and public API fields.
- Maintain at least two authorized operators who can deploy, read logs, restore data, revoke access, and execute rollback.
- Retire Firebase only after the rollback window closes, legacy signed links are accounted for, retention/deletion is approved, and all required exports have been restored successfully.
- Remove unused Firebase service accounts, OAuth callbacks, CI secrets, and DNS routes after confirming no workflow depends on them.

## References

- [Cloudflare Next.js guide and vinext compatibility status](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/)
- [Cloudflare Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [Cloudflare Access One-time PIN](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/)
- [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) and [limits](https://developers.cloudflare.com/d1/platform/limits/)
- [R2 pricing](https://developers.cloudflare.com/r2/pricing/)
- [Better Auth documentation](https://www.better-auth.com/docs)
