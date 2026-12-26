import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { verifyGitHubWebhookSignature } from "../lib/control/github.ts";
import { buildControlOpenApiSpec } from "../lib/control/openapi.ts";
import { isSafePublicHttpsUrl } from "../lib/security.ts";

test("GitHub webhook HMAC-SHA256 verification accepts valid signatures and rejects invalid ones", () => {
  const prev = process.env.GITHUB_WEBHOOK_SECRET;
  process.env.GITHUB_WEBHOOK_SECRET = "test-webhook-secret-xyz";
  try {
    const body = JSON.stringify({ ref: "refs/heads/main", after: "abc1234" });
    const sig = "sha256=" + createHmac("sha256", "test-webhook-secret-xyz").update(body).digest("hex");
    assert.equal(verifyGitHubWebhookSignature(body, sig), true);
    assert.equal(verifyGitHubWebhookSignature(body, "sha256=deadbeef"), false);
    assert.equal(verifyGitHubWebhookSignature(body, null), false);
  } finally {
    if (prev === undefined) delete process.env.GITHUB_WEBHOOK_SECRET;
    else process.env.GITHUB_WEBHOOK_SECRET = prev;
  }
});

test("OpenAPI 3.1 specification documents all required /api/v1 Control endpoints", () => {
  const spec = buildControlOpenApiSpec();
  assert.equal(spec.openapi, "3.1.0");
  for (const route of [
    "/api/v1/dashboard",
    "/api/v1/apps",
    "/api/v1/apps/{id}/health",
    "/api/v1/apps/{id}/users",
    "/api/v1/apps/{id}/settings",
    "/api/v1/apps/{id}/analytics",
    "/api/v1/apps/{id}/logs",
    "/api/v1/apps/{id}/deployments",
    "/api/v1/users",
    "/api/v1/sessions",
    "/api/v1/security",
    "/api/v1/databases",
    "/api/v1/servers",
    "/api/v1/notifications",
    "/api/v1/backups",
    "/api/v1/audit",
    "/api/v1/settings",
    "/api/v1/stream",
    "/api/v1/webhooks/github",
  ]) {
    assert.ok(route in spec.paths, `OpenAPI missing ${route}`);
  }
});

test("Control v2 dynamic app URL validation enforces SSRF protection", () => {
  assert.equal(isSafePublicHttpsUrl("https://bebest.am/"), true);
  assert.equal(isSafePublicHttpsUrl("https://immich.royalarm.uk/"), true);
  assert.equal(isSafePublicHttpsUrl("http://127.0.0.1:3000/"), false);
  assert.equal(isSafePublicHttpsUrl("https://192.168.1.1/"), false);
  assert.equal(isSafePublicHttpsUrl("https://169.254.169.254/latest"), false);
});

test("Control v2 MySQL migration and bridge define all 7 additive tables", () => {
  const mig = fs.readFileSync(path.join(process.cwd(), "database/mysql/migrations/001_control_v2.sql"), "utf8");
  const bridge = fs.readFileSync(path.join(process.cwd(), "database/mysql/bridge.php"), "utf8");
  for (const tbl of [
    "control_apps",
    "control_admin_sessions",
    "control_api_keys",
    "control_incidents",
    "control_security_events",
    "control_user_links",
    "control_backups",
  ]) {
    assert.ok(mig.includes(`CREATE TABLE IF NOT EXISTS ${tbl}`), `Migration missing ${tbl}`);
    assert.ok(bridge.includes(tbl), `bridge.php missing ${tbl}`);
  }
});
