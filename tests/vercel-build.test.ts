import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { buildCommand } from "../vercel.json";

test("Vercel migrates only production and stops on failure", (t) => {
  const cwd = mkdtempSync(resolve(tmpdir(), "bookmyhour-build-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const bin = resolve(cwd, "node_modules/.bin");
  mkdirSync(bin, { recursive: true });
  for (const name of ["node", "prisma", "npm"]) {
    writeFileSync(
      resolve(bin, name),
      `#!/bin/sh
echo "${name} $*"
if [ "$FAIL" = "${name}" ]; then exit 1; fi
`,
      { mode: 0o755 },
    );
  }
  assert.equal(buildCommand, "sh scripts/vercel-build.sh");
  function run(env: Record<string, string | undefined>) {
    return spawnSync("/bin/sh", [resolve("scripts/vercel-build.sh")], {
      cwd,
      env: { PATH: bin, NODE_ENV: "production", ...env },
      encoding: "utf8",
    });
  }
  const prod = { VERCEL_ENV: "production" };
  for (const env of [
    {},
    { VERCEL_ENV: "preview" },
    { VERCEL_ENV: "development" },
    { ...prod, VERCEL_TARGET_ENV: "staging" },
  ]) {
    const result = run(env);
    assert.equal(result.status, 0);
    assert.doesNotMatch(result.stdout, /prisma migrate/);
    assert.match(result.stdout, /npm run build/);
  }
  const result = run(prod);
  assert.equal(result.status, 0);
  assert.match(
    result.stdout.replaceAll("\n", " "),
    /node scripts\/check-env.mjs.*prisma migrate deploy.*npm run build/,
  );
  for (const FAIL of ["node", "prisma"]) {
    const failure = run({ ...prod, FAIL });
    assert.equal(failure.status, 1);
    assert.doesNotMatch(failure.stdout, /npm run build/);
    if (FAIL === "node") assert.doesNotMatch(failure.stdout, /prisma migrate/);
  }
});
