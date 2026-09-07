import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseUserImport } from "../app/lib/user-import";

test("downloadable example is valid for both administrative roles", () => {
  const example = readFileSync("public/examples/users-import.json", "utf8");
  for (const role of ["ADMIN", "SUPERADMIN"]) {
    const result = parseUserImport(example, role);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.users.length, 2);
      assert.equal(result.users[1].availablePrivateClasses, 0);
      assert.equal(result.users[1].disabled, false);
    }
  }
});

test("rejects invalid documents and unexpected or mistyped fields", () => {
  for (const text of [
    "{",
    "null",
    "{}",
    "[]",
    JSON.stringify(
      Array.from({ length: 501 }, (_, i) => ({ email: `u${i}@example.com` })),
    ),
  ]) {
    assert.equal(parseUserImport(text, "ADMIN").ok, false);
  }
  for (const fields of [
    { email: "bad" },
    { disabled: "false" },
    { availableClasses: -1 },
    { availablePrivateClasses: 1.5 },
    { availableClasses: 2147483648 },
    { role: "OWNER" },
    { password: "secret" },
    { deleted: true },
  ]) {
    assert.equal(
      parseUserImport(
        JSON.stringify([{ email: "a@example.com", ...fields }]),
        "ADMIN",
      ).ok,
      false,
    );
  }
});

test("normalizes emails and rejects duplicates after normalization", () => {
  const result = parseUserImport('[{"email":" A@Example.com "}]', "ADMIN");
  assert.equal(result.ok && result.users[0].email, "a@example.com");
  const duplicate = parseUserImport(
    '[{"email":"A@example.com"},{"email":" a@example.com "}]',
    "ADMIN",
  );
  assert.equal(!duplicate.ok && duplicate.error, "duplicates");
});

test("enforces creation privileges across the whole batch", () => {
  const batch =
    '[{"email":"a@example.com"},{"email":"b@example.com","role":"SUPERADMIN"}]';
  assert.equal(parseUserImport(batch, "ADMIN").ok, false);
  assert.equal(parseUserImport(batch, "SUPERADMIN").ok, true);
  assert.equal(
    parseUserImport('[{"email":"a@example.com","role":"ADMIN"}]', "ADMIN").ok,
    true,
  );
  for (const role of ["CLIENT", "", "UNKNOWN"])
    assert.equal(parseUserImport(batch, role).ok, false);
});
