import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { evidence, legalVersion, accepts } from "../app/lib/legal";

test("business evidence includes the complete localised terms and storage inventory", () => {
  for (const locale of ["es", "en", "ca"]) {
    const proof = evidence(locale, "test@example.invalid", {
      name: "Test",
      slug: "test",
      sector: "Yoga",
      contact: "Test",
    });
    const docs = proof.snapshot.documents;
    assert.equal(proof.version, legalVersion);
    assert.deepEqual(
      docs,
      JSON.parse(readFileSync("messages/" + locale + ".json", "utf8"))
        .legalDocs,
    );
    for (const name of [
      "agenda-owner",
      "agenda-recover",
      "agenda-signup",
      "turnia-view",
      "turnia-notice-v3",
      "turnia-business-google",
      "turnia-customer",
      "turnia-check",
      "turnia-google",
      "NEXT_LOCALE",
      "visit-",
      "next-auth",
    ]) {
      assert.ok(
        JSON.stringify(docs.cookies).includes(name),
        locale + " " + name,
      );
    }
    assert.ok(docs.privacy.some(([title]) => title.includes("Google")));
    assert.ok(docs.booking.some(([title]) => /desist|withdraw/i.test(title)));
  }
  assert.equal(
    accepts({
      version: "old",
      usage: "yes",
      processing: "yes",
      nonMedical: "yes",
    }),
    false,
  );
});

test("offline worker removes legacy caches and never serves private pages from storage", async () => {
  const handlers: Record<string, (event: unknown) => void> = {};
  const deleted: string[] = [];
  const origin = "https://bookmyhour.example";
  runInNewContext(readFileSync("public/sw.js", "utf8"), {
    URL,
    Response,
    fetch: async () => {
      throw Error("offline");
    },
    self: {
      location: { origin },
      clients: { claim: async () => {} },
      addEventListener: (name: string, handler: (typeof handlers)[string]) => {
        handlers[name] = handler;
      },
    },
    caches: {
      keys: async () => ["runtime-v5.1.0", "static-v5.1.0", "other"],
      delete: async (key: string) => deleted.push(key),
    },
  });
  let activation: Promise<void> | undefined;
  handlers.activate({
    waitUntil: (work: Promise<void>) => (activation = work),
  });
  await activation;
  assert.deepEqual(deleted.sort(), ["runtime-v5.1.0", "static-v5.1.0"]);
  for (const path of [
    "/es/cliente",
    "/es/bo/users",
    "/es/account",
    "/api/privacy/empresa",
    "/es/empresa?_rsc=1",
  ]) {
    const request = {
      url: origin + path,
      method: "GET",
      mode: "cors",
      destination: "",
    };
    handlers.fetch({
      request,
      respondWith: () => assert.fail("private response intercepted"),
    });
    let result: Promise<Response> | undefined;
    handlers.fetch({
      request: { ...request, mode: "navigate" },
      respondWith: (work: Promise<Response>) => (result = work),
    });
    const reply = await result;
    assert.equal(reply?.status, 503);
    assert.equal(reply?.headers.get("cache-control"), "no-store");
  }
});
