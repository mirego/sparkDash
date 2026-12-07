# Sync #14 e2e results (card t_3fe9be32)
Date: 2026-12-07. Host: anton (Ubuntu, DGX Spark). Browser: Chromium via Playwright 1.63, HEADED on Xvnc :20, video on (converted to mp4).
Tree: merge commit b5324ee (parents 62e81a8692, 292bc1bc2c). package.json version: 2.3.9 (unchanged).
Stack: `tests/fixtures/request-activity-stack.sh` (fake auth-proxy :18317 + branch server :5611). Videos are attached in the PR description (user-attachments), not stored in git.

## Headed e2e (recorded) — 3 passed, 0 failed
- `tests/request-activity.e2e.ts`: 2 passed (32.2s). Overview recent activity; Activity page and pinned Open LLM requests panel.
- `tests/fork-features.e2e.ts`: 1 passed (9.4s). Overview Spark card per-key pill `sbre ×3` (plus un-chipped `hermes`); Spark detail page `Open requests (4)` box and header pills; release metadata: `/api/health` version 2.3.9 and Settings About shows 2.3.9. The /ws snapshot is relayed from the real server, with the fixture Spark overlaid by data built from the fake proxy /inflight.

## Accepted limitation (PO ruling by richard, recorded on card)
`apikey-display.e2e.ts` and `overview.e2e.ts` need a live fleet. A bare/fixture stack cannot exercise them. They keep vitest coverage. A live-fleet e2e pass belongs to post-merge staging E2E. Not a merge blocker.

## Other gates (parent card)
vitest 1455/1455, tsc clean, vite build ok, i18n:check pass, test:server 2543 pass / 13 fail / 24 skip (13 gpuclock @reboot/cron failures identical on clean origin/release/custom, host-related).
