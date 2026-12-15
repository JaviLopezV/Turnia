import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { GET } from "../app/api/cron/reminders/route";

test("cron rejects unauthenticated requests before accessing reservations", async () => {
  const response = await GET(new Request("https://test.invalid/api/cron/reminders"));
  assert.equal(response.status, 401);
});

test("production validation rejects missing secrets and test senders without logging values", () => {
  const url = "https://turnia.invalid";
  const config = {
    NEXTAUTH_URL: url, NEXT_PUBLIC_SITE_URL: url, APP_URL: url,
    DATABASE_URL: "postgresql://db.invalid/test",
    NEXTAUTH_SECRET: "a".repeat(32), CRON_SECRET: "b".repeat(32),
    NEXT_PUBLIC_LEGAL_OWNER: "Test", NEXT_PUBLIC_PLATFORM_NAME: "Turnia",
    NEXT_PUBLIC_CONTACT_EMAIL: "contact@test.invalid",
    UPSTASH_REDIS_REST_URL: "https://redis.invalid", UPSTASH_REDIS_REST_TOKEN: "test",
    SMTP_HOST: "smtp.resend.com", SMTP_PORT: "465", SMTP_SECURE: "true",
    SMTP_FROM: "Turnia <test@test.invalid>", SMTP_USER: "resend", SMTP_PASS: "test",
  };
  const check = (env: typeof config) =>
    spawnSync(process.execPath, ["scripts/check-env.mjs"], { env: { ...env, NODE_ENV: "production" }, encoding: "utf8" });
  assert.equal(check(config).status, 0);
  for (const change of [{CRON_SECRET: ""}, {SMTP_FROM: "onboarding@resend.dev"}, {APP_URL: "http://localhost"}]) {
    const result = check({...config, ...change});
    assert.equal(result.status, 1);
    assert.ok(!result.stderr.includes(config.NEXTAUTH_SECRET));
  }
});
