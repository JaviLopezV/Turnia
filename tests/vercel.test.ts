import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { GET } from "../app/api/cron/reminders/route";

test("cron rejects unauthenticated requests before accessing reservations", async () => {
  const response = await GET(
    new Request("https://test.invalid/api/cron/reminders"),
  );
  assert.equal(response.status, 401);
});

test("production validation rejects missing secrets and test senders without logging values", () => {
  const url = "https://turnia.invalid";
  const config = {
    NEXTAUTH_URL: url,
    NEXT_PUBLIC_SITE_URL: url,
    APP_URL: url,
    DATABASE_URL: "postgresql://db.invalid/test",
    NEXTAUTH_SECRET: "a".repeat(32),
    CRON_SECRET: "b".repeat(32),
    NEXT_PUBLIC_LEGAL_OWNER: "Test",
    NEXT_PUBLIC_PLATFORM_NAME: "Turnia",
    NEXT_PUBLIC_CONTACT_EMAIL: "contact@test.invalid",
    UPSTASH_REDIS_REST_URL: "https://redis.invalid",
    UPSTASH_REDIS_REST_TOKEN: "test",
    SMTP_HOST: "smtp.resend.com",
    SMTP_PORT: "465",
    SMTP_SECURE: "true",
    SMTP_FROM: "Turnia <test@test.invalid>",
    SMTP_USER: "resend",
    SMTP_PASS: "test",
  };
  const check = (env: typeof config) =>
    spawnSync(process.execPath, ["scripts/check-env.mjs"], {
      env: { ...env, NODE_ENV: "production" },
      encoding: "utf8",
    });
  assert.equal(check(config).status, 0);
  for (const change of [
    { CRON_SECRET: "" },
    { SMTP_FROM: "onboarding@resend.dev" },
    { APP_URL: "http://localhost" },
  ]) {
    const result = check({ ...config, ...change });
    assert.equal(result.status, 1);
    assert.ok(!result.stderr.includes(config.NEXTAUTH_SECRET));
  }
});

test("external scheduler authenticates and defers late reservations", async (t) => {
  const { prisma } = await import("../app/lib/prisma");
  const { privacyJobs } = await import("../app/lib/privacy");
  const cleanup = t.mock.method(privacyJobs, "retention", async () => {});
  const original = process.env.CRON_SECRET;
  t.after(() => {
    if (original === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = original;
  });
  process.env.CRON_SECRET = "test-only";
  const request = (token: string) =>
    new Request("https://test.invalid/api/cron/reminders", {
      headers: { Authorization: "Bearer " + token },
    });
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const query = t.mock.fn(async () => {
    t.mock.timers.tick(10_000);
    return [{ id: "late" }];
  });
  const claim = t.mock.fn(async () => ({ count: 0 }));
  const { findMany, updateMany } = prisma.reservation;
  t.after(() => {
    Object.assign(prisma.reservation, { findMany, updateMany });
  });
  Object.assign(prisma.reservation, { findMany: query, updateMany: claim });
  assert.equal((await GET(request("wrong"))).status, 401);
  assert.equal(query.mock.callCount(), 0);
  const response = await GET(request("test-only"));
  assert.equal(response.status, 200);
  assert.equal(cleanup.mock.callCount(), 1);
  assert.deepEqual(await response.json(), {
    processed: 0,
    failed: 0,
    pending: 1,
  });
  assert.equal(claim.mock.callCount(), 0);

  // Keep the failure visible to the scheduler without logging private details.
  const log = t.mock.method(console, "error", () => {});
  cleanup.mock.mockImplementation(async () => {
    throw Object.assign(new Error("sensitive query"), { code: "P2028" });
  });
  const failed = await GET(request("test-only"));
  assert.equal(failed.status, 503);
  assert.deepEqual(await failed.json(), {
    processed: 0,
    failed: 0,
    pending: 1,
    retentionFailed: true,
  });
  assert.deepEqual(log.mock.calls[0].arguments, ["Cron retention failed", "P2028"]);
  assert.equal(claim.mock.callCount(), 0);
});
