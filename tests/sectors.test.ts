import test from "node:test";
import assert from "node:assert/strict";
import { sectors } from "../app/lib/sector-pages";
import { capacity } from "../app/lib/capacity";

test("sector pages have distinct paths, translated copy and two usable schedules", () => {
  assert.equal(new Set(sectors.map((s) => s.slug)).size, 6);
  for (const sector of sectors) {
    for (const lang of ["es", "en", "ca"] as const) {
      assert.ok(sector[lang].every((s) => s.trim().length));
      assert.notEqual(sector[lang][3], sector[lang][4]);
    }
    assert.notDeepEqual(...sector.plans);
    for (const plan of sector.plans) assert.ok(capacity(plan)?.total);
  }
});
