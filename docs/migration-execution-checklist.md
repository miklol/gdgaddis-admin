# GDG Addis migration execution checklist - admin

**Last updated:** 4 December 2026  
**Status:** planning only; no production migration task is marked complete.

This is the durable resume point for the `gdgaddis-admin` repository. The public website has its own checklist in `gdgaddis-web/docs/migration-execution-checklist.md`. Read both before a task that spans repositories.

## How an agent resumes

1. Inspect this repo's `git status --short`, branch, `AGENTS.md`, and `README.md`; preserve any existing changes.
2. Read `docs/README.md`, `docs/gdg-addis-admin-migration-plan.md`, `docs/firestore-to-d1-data-migration.md`, and `docs/admin-auth-and-security.md`.
3. If the request covers both repos, inspect the web worktree and checklist separately before editing either repo.
4. Choose the first item below that is in scope, not done, and has no unfinished dependency. Mark it `IN PROGRESS` before implementation.
5. Implement only that item or the explicit user scope. Run its listed checks. Do not deploy, alter DNS, or use production data unless explicitly asked.
6. Change the task to `DONE` only if its acceptance criteria and checks pass. Otherwise leave it open and record the concrete blocker and next action.
7. Append a short evidence row with date, task ID, files/area, actual checks/results, and commit hash if one was explicitly requested.

### Status vocabulary

- `NOT STARTED` - no implementation started.
- `IN PROGRESS` - current session is actively working on it.
- `BLOCKED` - a named dependency or failed check prevents safe completion; include the next action.
- `DONE` - acceptance criteria are met and evidence is recorded.

Never infer `DONE` from a plan, an attempted command, or a zero-test report.

## Ordered work items

| ID | Task | Depends on | Acceptance / verification | Status |
|---|---|---|---|---|
| ADM-01 | Confirm data ownership, retention, and migration inventory | None | Authorized read-only inventory records collections, shapes/counts, indexes, Storage objects, sensitive fields, and deletion/retention decisions. No export is committed or placed in preview. | NOT STARTED |
| ADM-02 | Close approved event-specific cleanup and test the current baseline | ADM-01 | Owner decides whether old gifts, credits, job-board, feedback, and event-only data is retained. Current production behavior is documented; `npm test` discovers tests on Windows and CI, and `npm run lint` and `npm run build` pass. | NOT STARTED |
| ADM-03 | Run Next.js/Workers compatibility and auth spike | None; before framework/auth migration | Test the current app's route handlers, server actions, cookies, middleware/redirects, email, D1 transaction, and R2 upload on the proposed runtime. Record vinext beta limitations and a rollback path. | NOT STARTED |
| ADM-04 | Approve identity and authorization model | ADM-03 | Choose Access OTP, Better Auth, or a documented combination; define roles/allowlist, speaker ownership, recovery, session expiry/revocation, and Google OAuth decision. No role is granted solely by sign-in. | NOT STARTED |
| ADM-05 | Design D1 schema and repeatable importer | ADM-01, ADM-03 | Approved schema, constraints, indexes, migration versions, test fixtures, idempotency behavior, and reconciliation report. Validate with synthetic data in disposable D1. | NOT STARTED |
| ADM-06 | Migrate approved photos and link-only documents | ADM-01, ADM-03 | Approved images copied/checksummed to isolated R2; visibility and upload rules tested; D1 metadata points to R2. Drive files remain in Drive and permissions are checked. | NOT STARTED |
| ADM-07 | Implement and test auth, API, and email on the target runtime | ADM-03, ADM-04, ADM-05 | Organizer role denial, speaker ownership, proposal flows, email links, rate limits, CORS, and legacy signed-link overlap work in staging. Existing signing keys are preserved until old links are accounted for. | NOT STARTED |
| ADM-08 | Rehearse production data cutover, restore, and load tests | ADM-05, ADM-06, ADM-07 | Final export/import procedure reconciles counts/relationships/files; restore works; event-day load and recovery targets pass; data owner approves. | NOT STARTED |
| ADM-09 | Cut over admin/API and retire Firebase | ADM-08 and WEB-05 (web repo) | Write freeze, final import, smoke tests, alerts, rollback window, legacy-link plan, and owner sign-off complete. Retire Firebase only after reconciliation and retention approval. | NOT STARTED |

## Guardrails and known facts

- Ordinary local admin development can read/write production. Use the documented Firebase emulator workflow with synthetic data for interactive tests.
- `BETTER_AUTH_URL` exists as a validated origin helper/fallback; Better Auth itself is not installed or active because of that helper.
- Existing signed email links depend on purpose-specific HMAC secrets and document IDs. Do not rotate secrets or remap IDs until a tested compatibility plan covers existing mail.
- Current `npm test` uses a quoted glob that may discover zero tests on Windows. Run explicit test files and report the script behavior until fixed.
- Until the admin test glob is fixed, explicit test-file runs are useful validation but do not complete ADM-02; the package command must reliably discover tests.
- Cloudflare D1 is not a drop-in Firestore replacement. Recreate constraints and all required authorization in server-side code; do not expose Firestore's former public projections without review.
- This checklist never authorizes production exports, migrations, DNS changes, or resource deletion by itself.

## Evidence log

Append one line per completed or blocked task; do not include secrets, raw exports, or personal data.

| Date | Task ID | Change summary | Checks and actual result | Commit |
|---|---|---|---|---|
