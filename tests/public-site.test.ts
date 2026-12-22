import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

test("offline navigation never replays personal responses", async () => {
  const handlers = new Map<string, (event: unknown) => void>();
  const deleted: string[] = [];
  const origin = "https://test.invalid";
  runInNewContext(readFileSync("public/sw.js", "utf8"), {
    URL, Response,
    self: {
      location: { origin },
      clients: { claim() {} },
      addEventListener: (key: string, handler: (event: unknown) => void) => handlers.set(key, handler),
    },
    caches: {
      keys: async () => ["runtime-v5.1.0", "static-v5.1.0", "other"],
      delete: (key: string) => deleted.push(key),
    },
    fetch: async () => { throw Error("offline"); },
  });
  let pending!: Promise<Response>;
  const capture = (promise: Promise<Response>) => { pending = promise; };
  handlers.get("activate")!({ waitUntil: capture });
  await pending;
  assert.deepEqual(deleted, ["runtime-v5.1.0", "static-v5.1.0"]);
  for (const path of ["/api/auth/session", "/es/bo/users?_rsc=x", "/es/cliente"]) {
    handlers.get("fetch")!({ request: { url: origin + path, method: "GET" }, respondWith: assert.fail });
  }
  handlers.get("fetch")!({
    request: { url: origin + "/ca/empresa?secret=123", method: "GET", mode: "navigate" },
    respondWith: capture,
  });
  const result = await pending;
  assert.equal(result.status, 503);
  const html = await result.text();
  assert.match(html, /Sense connexió/);
  assert.doesNotMatch(html, /secret/);
});

test("sitemap lists only localized homepages", async () => {
  process.env.NEXT_PUBLIC_SITE_URL = "https://test.invalid/";
  const { default: sitemap } = await import("../app/sitemap");
  const { default: robots } = await import("../app/robots");
  assert.deepEqual(sitemap().map(entry => entry.url), ["es", "en", "ca"].map(lang => "https://test.invalid/" + lang));
  assert.equal(robots().sitemap, "https://test.invalid/sitemap.xml");
});
