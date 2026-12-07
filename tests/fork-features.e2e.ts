/**
 * E2E — fork-only features on a Spark card and Spark detail page (t_3fe9be32, sync #14).
 *
 * Uses the isolated request-activity stack (tests/fixtures/request-activity-stack.sh):
 * fake auth-proxy /inflight on :18317 and a branch server on :5611. The fixture Sparks are not
 * reachable hosts, so the /ws snapshot is relayed from the REAL server and only the anton
 * Spark is overlaid with online metrics + `activeUsers` built from the fake proxy's /inflight
 * payload (same shape the real PerKeyUsageTracker emits). Never point at :5555 / :8317.
 *
 * Covers: per-key ×N chips on the Overview Spark card, the Spark-detail Open requests box and
 * header pills, and the release metadata (version 2.3.9) from /api/health and Settings > About.
 */
import { test, expect } from "@playwright/test";
import { makeSpark } from "../src/testing/fixtures";

const BASE = process.env.E2E_BASE_URL || "http://127.0.0.1:5611";
const FAKE = process.env.FAKE_INFLIGHT_URL || "http://127.0.0.1:18317";
const EXPECTED_VERSION = "2.3.9";

test("per-key xN chips, Spark-detail Open requests box, release metadata", async ({ page }) => {
  await page.request.post(`${FAKE}/_ctl/reset`);
  await page.request.post(`${FAKE}/_ctl/mode`, { data: { mode: "legacy" } });
  const start = (id: string, user: string, extra = {}) =>
    page.request.post(`${FAKE}/_ctl/start`, { data: { id, user, model: "fixture-model", promptEstTokens: 3000, sparkId: "anton", ...extra } });
  await start("req-x1", "sbre");
  await start("req-x2", "sbre");
  await start("req-x3", "sbre");
  await start("req-y1", "hermes", { promptEstTokens: 900 });
  await page.request.post(`${FAKE}/_ctl/stream`, { data: { id: "req-x1", completionEstTokens: 1200 } });
  await page.request.post(`${FAKE}/_ctl/stream`, { data: { id: "req-x2", completionEstTokens: 800 } });
  await page.request.post(`${FAKE}/_ctl/stream`, { data: { id: "req-y1", completionEstTokens: 300 } });

  // Release metadata from the server's version endpoint.
  const health = await (await page.request.get(`${BASE}/api/health`)).json();
  expect(health.version).toBe(EXPECTED_VERSION);

  // Relay /ws, overlaying anton with live open requests taken from the fake proxy.
  await page.routeWebSocket(/\/ws/, async (ws) => {
    const server = ws.connectToServer();
    server.onMessage(async (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg.type === "snapshot") {
          const inflight = await (await page.request.get(`${FAKE}/inflight`)).json();
          const activeUsers = Object.entries(inflight.users as Record<string, { requests: any[] }>).map(([label, u]) => ({
            label, requests: u.requests.length, waiting: u.requests.some((r) => r.phase === "waiting"),
            openRequests: u.requests.map((r) => ({ id: r.id, phase: r.phase, model: r.model, promptEstTokens: r.promptEstTokens, completionEstTokens: r.completionEstTokens, maxTokens: r.maxTokens, ageSec: r.ageSec })),
          }));
          const online = makeSpark("anton");
          const base = msg.sparks.find((s: any) => s.id === "anton") || {};
          const proxyOpenRequests = {
            status: "ok", fetchedAt: Date.now(), generatedAt: Date.now(), schemaVersion: 2, unattributedCount: 0,
            requests: Object.entries(inflight.users as Record<string, { requests: any[] }>).flatMap(([label, u]) =>
              u.requests.map((r) => ({ id: r.id, label, model: r.model, state: r.phase === "waiting" ? "queued" : "streaming" }))),
          };
          const llm = { ...online.metrics.llm[0], backend: "vllm", queueHint: "Engine queue active", activeUsers, proxyOpenRequests };
          const patched = { ...base, ...online, id: "anton", name: "Anton", lanIp: base.lanIp, metrics: { ...online.metrics, llm: [llm] } };
          msg.sparks = msg.sparks.map((s: any) => (s.id === "anton" ? patched : s));
          ws.send(JSON.stringify(msg));
          return;
        }
      } catch { /* fall through */ }
      ws.send(raw);
    });
  });

  await page.goto(`${BASE}/`);
  const pills = page.locator('[data-testid="inflight-req-pills"]').first();
  await expect(pills).toBeVisible({ timeout: 20_000 });
  await expect(pills.locator(".tag")).toHaveCount(2);
  await expect(pills.locator(".tag").nth(0)).toContainText(/sbre ×3/);
  await expect(pills.locator(".tag").nth(1)).toContainText(/hermes · /);
  await expect(pills.locator(".tag").nth(1)).not.toContainText("×");
  await page.waitForTimeout(2500);

  await page.goto(`${BASE}/spark/anton`);
  await expect(page.getByText(/Open requests \(4\)/)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-testid="inflight-req-pills"]').first()).toContainText("sbre ×3");
  await page.getByText(/Open requests \(4\)/).scrollIntoViewIfNeeded();
  await page.waitForTimeout(3000);

  // Release metadata in the UI: Settings > About.
  await page.goto(`${BASE}/`);
  await page.getByRole("button", { name: /settings/i }).first().click().catch(() => page.goto(`${BASE}/settings`));
  await expect(page.getByText(new RegExp(`v?${EXPECTED_VERSION.replace(/\./g, "\\.")}`)).first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(2500);
});
