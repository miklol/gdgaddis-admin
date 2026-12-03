---
name: repo-delivery
description: Plan, implement, verify, and optionally commit a focused change in the GDG Addis web or admin repository. Use when asked to carry work through tests and a build.
---

# Repository delivery

Use this workflow for implementation requests. Follow the open repository's `AGENTS.md`, `README.md`, and any relevant project-specific guidance.

## 1. Inspect and plan

- Confirm the repository root and inspect `git status --short` before editing. Preserve existing user changes; never discard unrelated work.
- Read relevant source, tests, scripts, and documentation. Do not open or print `.env` files, credentials, or other secrets.
- Summarize the goal, likely files, risks, and verification steps before making changes.
- If the user requests planning only, return the plan without editing.
- For normal implementation requests, proceed with a focused plan. Ask only when a consequential product or security decision cannot be safely inferred.

## 2. Implement

- Make the smallest complete change, following existing patterns.
- Update directly related documentation and tests.
- Do not deploy, change DNS, migrate production data, or alter external services unless explicitly requested.
- Do not install dependencies unless a manifest changed or validation fails because a required dependency is missing.

## 3. Verify

- Run the narrowest relevant tests, then the relevant lint/type-check/build commands from `package.json`.
- For the Astro site, use its documented `npm test` and `npm run build` scripts when relevant.
- For the admin app, use its documented `npm test`, `npm run lint`, and `npm run build` scripts when relevant.
- Check that test commands actually discover and run tests. If a command reports zero tests, run the matching test files directly and report the script issue rather than claiming the suite passed.
- Review `git diff --check`, `git status --short`, and the final diff. Report any checks that could not run and why.

## 4. Commit when requested

- Commit only when the user's request explicitly asks for a commit or a full workflow ending in a commit.
- Before committing, stage only files in scope, inspect the staged diff, and confirm it contains no secrets or unrelated changes.
- Create a local commit on the current branch after relevant checks pass. Never push, amend, or rewrite history unless explicitly requested.

## 5. Report

Summarize the plan and implementation, list the verification commands and their actual results, and include the commit hash if a commit was created.

## Resuming GDG Addis migration work in a new session

- Treat repository documents, not chat history, as the durable source of progress.
- For migration tasks, read `docs/README.md`, the migration plan, and `docs/migration-execution-checklist.md` before choosing work.
- If the user asks for both repositories, inspect both worktrees, branches, and checklists independently before editing. Keep changes and verification scoped to each repository.
- Select the first in-scope checklist item that is not `DONE` and has no unfinished dependency. If the task is outside the checklist, explain the new task before adding it.
- Mark the selected task `IN PROGRESS` before editing. Afterward, mark it `DONE` only if its stated acceptance criteria and checks pass. If blocked, record the exact failed check/dependency and next action.
- Append checklist evidence with the date, task ID, changed areas, actual commands/results, and commit hash if applicable. Never mark a task done based only on an attempted build or a test command that found zero tests.
- For combined web/admin changes, update and verify each repository's checklist separately. Do not assume one repo's test/build validates the other.
- Do not deploy, change DNS, access or migrate production data, or modify external services unless explicitly requested.

New-session prompt:

> Continue the GDG Addis migration from `docs/migration-execution-checklist.md`. Work on the next unblocked item for [web/admin/both]. Inspect existing changes first, plan, implement, run the relevant checks, and update the checklist with evidence. Do not deploy or commit unless I ask.
