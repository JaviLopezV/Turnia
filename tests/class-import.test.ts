import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseClassImport } from "../app/lib/class-import";

const now = new Date("2030-10-01T10:00:00Z");
const session = {
  title: "Pilates",
  type: "COMUN",
  startsAt: "2030-10-07T09:00:00+02:00",
  endsAt: "2030-10-07T10:00:00+02:00",
  capacity: 10,
};
const parse = (value: unknown, role = "ADMIN") =>
  parseClassImport(JSON.stringify(value), role, now);

test("example imports for ADMIN and SUPERADMIN, but not CLIENT", () => {
  const example = readFileSync("public/examples/classes-import.json", "utf8");
  for (const role of ["ADMIN", "SUPERADMIN"]) {
    const result = parseClassImport(example, role, now);
    assert.equal(result.ok, true);
    if (result.ok)
      assert.equal(
        result.sessions[0].startsAt.toISOString(),
        "2030-10-07T07:00:00.000Z",
      );
  }
  assert.equal(parse([session], "CLIENT").ok, false);
});

test("rejects malformed files, unknown fields and invalid capacities or dates", () => {
  assert.equal(parseClassImport("{", "ADMIN", now).ok, false);
  for (const value of [null, {}, [], Array(501).fill(session)])
    assert.equal(parse(value).ok, false);
  for (const fields of [
    { title: " " },
    { type: "OTHER" },
    { capacity: 0 },
    { capacity: 1.5 },
    { capacity: "10" },
    { capacity: 2147483648 },
    { recurrence: "3m" },
    { startsAt: "2030-02-30T09:00:00Z" },
    { startsAt: "2030-10-07T09:00:00" },
  ]) {
    assert.equal(parse([{ ...session, ...fields }]).ok, false);
  }
});

test("validates chronology and Madrid calendar days", () => {
  for (const fields of [
    { endsAt: session.startsAt },
    { endsAt: "2030-10-07T08:00:00+02:00" },
    { endsAt: "2030-10-08T01:00:00+02:00" },
    {
      startsAt: "2029-10-07T09:00:00+02:00",
      endsAt: "2029-10-07T10:00:00+02:00",
    },
  ])
    assert.equal(parse([{ ...session, ...fields }]).ok, false);
  // Different UTC days, same Madrid day.
  assert.equal(
    parse([
      {
        ...session,
        startsAt: "2030-10-06T23:00:00Z",
        endsAt: "2030-10-07T00:00:00Z",
      },
    ]).ok,
    true,
  );
  // Same UTC day, different Madrid days.
  assert.equal(
    parse([
      {
        ...session,
        startsAt: "2030-10-07T21:00:00Z",
        endsAt: "2030-10-07T23:00:00Z",
      },
    ]).ok,
    false,
  );
});

test("detects duplicates using instants regardless of timezone notation", () => {
  const result = parse([
    session,
    {
      ...session,
      startsAt: "2030-10-07T07:00:00Z",
      endsAt: "2030-10-07T08:00:00Z",
    },
  ]);
  assert.equal(!result.ok && result.error, "duplicates");
  assert.equal(parse([session, { ...session, type: "PRIVADA" }]).ok, true);
});
