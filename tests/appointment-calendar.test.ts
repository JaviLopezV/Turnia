import { test } from "node:test";
import assert from "node:assert/strict";
import { appointmentCalendar } from "../app/lib/appointment-calendar";
import { withoutReturnVisit } from "../app/lib/client-filters";
import { canRequest } from "../app/lib/booking-calendar";

const now = new Date("2026-03-01T10:00:00Z");
const event = {
  id: "abc",
  state: "CONFIRMED",
  start: new Date("2026-03-29T00:30:00Z"),
  end: new Date("2026-03-29T01:30:00Z"),
  service: "Pilates, nivell; 1",
  business: "À".repeat(80) + "🌟\r\nATTENDEE:abc",
};

test("calendar preserves UTC across DST, folds UTF-8 and escapes user text", () => {
  const file = appointmentCalendar(event, now)!;
  assert.ok(file.endsWith("END:VCALENDAR\r\n"));
  for (const line of file.split("\r\n"))
    assert.ok(Buffer.byteLength(line) <= 75);
  const unfolded = file.replaceAll("\r\n ", "");
  assert.ok(
    unfolded.includes("DTSTART:20260329T003000Z\r\nDTEND:20260329T013000Z"),
  );
  assert.ok(
    unfolded.includes(
      "SUMMARY:Pilates\\, nivell\\; 1 · " +
        "À".repeat(80) +
        "🌟\\nATTENDEE:abc",
    ),
  );
  assert.ok(!unfolded.includes("\r\nATTENDEE:"));
  assert.ok(unfolded.includes("UID:abc@turnia"));
});

test("only future confirmed bookings can be exported", () => {
  for (const state of ["REQUESTED", "CANCELED", "ATTENDED", "ABSENT", "LATE"]) {
    assert.equal(appointmentCalendar({ ...event, state }, now), null);
  }
  assert.equal(appointmentCalendar(event, event.start), null);
  assert.equal(appointmentCalendar({ ...event, end: event.start }, now), null);
});

test("first available skips personal, closed and full slots", () => {
  const open = { mine: false, closed: false, free: 1 };
  const unavailable = [
    { ...open, mine: true },
    { ...open, closed: true },
    { ...open, free: 0 },
  ];
  assert.equal(unavailable.find(canRequest), undefined);
  assert.equal([...unavailable, open].find(canRequest), open);
});

test("return filter requires attendance and excludes ongoing relationships and blocks", () => {
  const row = { last: now, next: null, pending: 0, blocked: false };
  assert.ok(withoutReturnVisit(row, now));
  for (const change of [
    { last: null },
    { last: new Date(+now + 1) },
    { next: event.start },
    { pending: 1 },
    { blocked: true },
  ]) {
    assert.equal(withoutReturnVisit({ ...row, ...change }, now), false);
  }
});
