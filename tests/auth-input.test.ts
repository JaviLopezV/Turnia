import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { newPassword, mailLocale, emailCode } from "../app/lib/auth-input";
import { POST as reset } from "../app/api/auth/reset-password/route";
import { POST as verify } from "../app/api/auth/verify-email-code/route";
import { POST as resend } from "../app/api/auth/send-verify-code/route";
import { hashResetCode } from "../app/lib/resetCode";
import { prisma } from "../app/lib/prisma";

process.env["NODE_ENV" as string] = "test";
delete process.env.UPSTASH_REDIS_REST_URL;

test("password byte boundaries and email inputs", () => {
  assert.ok(newPassword.safeParse("é".repeat(36)).success);
  assert.ok(!newPassword.safeParse("é".repeat(36) + "a").success);
  assert.ok(!newPassword.safeParse("1234567").success);
  assert.ok(mailLocale.safeParse("ca").success);
  assert.ok(!mailLocale.safeParse('es"><a>').success);
  assert.ok(!emailCode.safeParse("12345a").success);
});

const email = "test@example.org";
const code = "123456";
const hash = hashResetCode(code);
function request() {
  return new NextRequest("http://localhost", {
    method: "POST",
    body: JSON.stringify({ email, code, password: "example-password" }),
  });
}

function mockUpdate() {
  const update = mock.fn(
    async (args: {
      where: Record<string, unknown>;
      data: Record<string, unknown>;
    }) => {
      assert.ok(args.where);
      return { count: 0 };
    },
  );
  Object.assign(prisma.user, { updateMany: update });
  return update;
}

test("resend only updates pending registrations and preserves status", async () => {
  const update = mockUpdate();
  assert.equal((await resend(request())).status, 200);
  const { where, data } = update.mock.calls[0].arguments[0];
  assert.deepEqual(where, {
    email,
    disabled: true,
    deleted: false,
    role: "CLIENT",
    emailVerifiedAt: null,
    verifyTokenHash: { not: null },
  });
  assert.deepEqual(Object.keys(data).sort(), [
    "verifyTokenExp",
    "verifyTokenHash",
  ]);
});

for (const [key, handler] of [
  ["reset", reset],
  ["verify", verify],
] as const) {
  test(
    key + " rejects a concurrent change after reading a valid code",
    async () => {
      Object.assign(prisma.user, {
        findUnique: async () => ({
          id: "1",
          [key + "TokenHash"]: hash,
          [key + "TokenExp"]: new Date(Date.now() + 60000),
        }),
      });
      const update = mockUpdate();
      const response = await handler(request());
      assert.equal(response.status, 400);
      const { where, data } = update.mock.calls[0].arguments[0];
      assert.equal(where[key + "TokenHash"], hash);
      assert.ok((where[key + "TokenExp"] as { gt: Date }).gt instanceof Date);
      assert.equal(where.deleted, false);
      assert.equal(where.disabled, key === "verify");
      assert.equal(data[key + "TokenHash"], null);
    },
  );
}
