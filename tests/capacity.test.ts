import test from "node:test";
import assert from "node:assert/strict";
import { capacity, group, salon } from "../app/lib/capacity";

test("no trailing break is required", () => {
  assert.deepEqual(capacity(salon)?.slots, [540, 590, 640, 690, 740]);
  assert.equal(capacity(salon)?.remaining, 0);
  assert.equal(capacity(group)?.total, 24);
  assert.equal(capacity(group)?.remaining, 10);
});
test("partial sessions and invalid plans", () => {
  assert.equal(capacity(["09:00", "09:29", "30", "0", "1"])?.total, 0);
  for (const values of [
    [],
    ["09:00", "09:00", "1", "0", "1"],
    ["24:00", "18:00", "1", "0", "1"],
    ["09:00", "10:00", "0", "0", "1"],
    ["09:00", "10:00", "30", "-1", "1"],
  ])
    assert.equal(capacity(values), null);
});
