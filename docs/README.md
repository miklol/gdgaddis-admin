# GDG Addis admin migration

This folder documents the back-office migration from GDG Sydney to GDG Addis. It is the admin-specific companion to the public-site migration plan in the `gdgaddis-web` repository.

**Status:** planning draft, written 4 December 2026. No production Cloudflare resources, DNS, authentication, database, or file migration have been created by these documents.

## Documents

- [Admin migration plan](./gdg-addis-admin-migration-plan.md) - phases, blockers, and admin-specific completion criteria.
- [Firestore-to-D1 data migration](./firestore-to-d1-data-migration.md) - record inventory, proposed relational mapping, export/import, and reconciliation.
- [Authentication and security](./admin-auth-and-security.md) - current auth flows, Cloudflare Access/Better Auth options, signed links, and authorization requirements.
- [Deployment and cutover runbook](./admin-deployment-and-cutover.md) - environment configuration, rehearsal, production cutover, rollback, and operations.
- [Migration execution checklist](./migration-execution-checklist.md) - durable admin task order and verification steps for a new bot session.

## Planning guardrails

- Firebase remains the production source of truth until migration and restore rehearsals pass.
- Do not use ordinary local admin development for writes: use the documented Firebase emulators and synthetic data.
- Better Auth is not installed merely because `BETTER_AUTH_URL` exists. Validate the runtime, schema, provider, email, and authorization design before adoption.
- Keep Cloudflare preview and production data, secrets, and buckets separate.
- Preserve the old application and signed-link behavior through a defined overlap period. Do not rotate HMAC keys or remove legacy routes casually.
- Do not export production data into Git, issues, chat, or a developer's unencrypted workspace.

## Related project facts

The current app is a Next.js App Router back office with Firestore, Firebase Auth for organizers, Firebase Storage for photos, a custom emailed-link speaker portal, and Resend. The detailed live data model, routes, and flows are maintained in the repository's [`PM.md`](../PM.md). Check it and the code before implementing a migration step; these planning documents do not supersede current behavior.

## Continue in a new session

In VS Code, select **GDG Delivery** from the agent picker and prompt:

> Continue the GDG Addis migration from `docs/migration-execution-checklist.md`. Work on the next unblocked item for both repos. Inspect existing changes first, plan, implement, run the relevant checks in each repo, and update both checklists with evidence. Do not deploy or commit unless I ask.

For admin-only work, replace “both repos” with “admin”. The checklist and skill are the durable progress record; commit them if another clone or machine must see them.
