import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import manifest from "../app/manifest";
import { brandedSender, platform, platformMessages } from "../app/lib/platform";

test("the public brand is consistent in all languages and the installed app", async () => {
  for (const locale of ["es", "en", "ca"]) {
    const messages = JSON.stringify(await platformMessages(locale));
    assert.ok(messages.includes(platform.name));
    assert.doesNotMatch(messages, /Turnia/);
  }
  assert.equal(manifest().name, platform.name);
  assert.equal(manifest().short_name, platform.name);
  for (const icon of manifest().icons ?? []) {
    const bytes = readFileSync("public" + icon.src);
    assert.equal(bytes.toString("hex", 0, 8), "89504e470d0a1a0a");
    assert.equal(
      bytes.readUInt32BE(16) + "x" + bytes.readUInt32BE(20),
      icon.sizes,
    );
  }
});

test("sender migration preserves the configured mailbox", () => {
  assert.equal(
    brandedSender("Turnia <mail@example.org>"),
    platform.name + " <mail@example.org>",
  );
  assert.equal(
    brandedSender("Team <mail@example.org>"),
    "Team <mail@example.org>",
  );
});
