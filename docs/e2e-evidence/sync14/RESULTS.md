# Sync #14 e2e results (card t_3fe9be32)
Date: 2026-12-07. Host: anton (Ubuntu, DGX Spark). Browser: Chromium via Playwright 1.63, HEADED on Xvnc :20, video on.
Tree: merge commit b5324ee (parents 62e81a8692, 292bc1bc2c). Version in package.json: 2.3.9 (unchanged).

## Headed e2e (recorded)
`tests/request-activity.e2e.ts` against the isolated stack `tests/fixtures/request-activity-stack.sh` (fake auth-proxy on :18317, branch server on :5611):
**2 passed (32.2s)**. Videos: `t3fe9be32-request-activity-1.mp4` (Overview recent activity: hydrate, start, stream, finish, outage, recovery) and `-2.mp4` (full Activity page, pinned Open LLM requests panel, category filters).
Exercised fork feature: request-activity view and Open LLM requests panel.

## Not green on this host (environmental)
- `tests/apikey-display.e2e.ts` and `tests/overview.e2e.ts` need a live fleet/proxy (fleet registry, LLM host). Against a bare local server they fail or skip (apikey-display: fleet registry not loaded, no /ws snapshot). They were not recorded as passing. They need the staging E2E downstream.
## Unit evidence for other fork features
- Per-key xN chips and Spark-detail Open Requests pills: `SparkCard.test.tsx` 29/29 pass (xN cumulation tests, lines ~189-230).
- Release metadata: package.json version 2.3.9.
- Parent card gates: vitest 1455/1455, tsc clean, vite build ok, i18n:check pass, test:server 2543 pass / 13 fail / 24 skip. The 13 failures are gpuclock @reboot/cron cases that fail the same way on clean origin/release/custom.
