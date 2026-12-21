import { test } from "node:test";
import assert from "node:assert/strict";
import {
  slotStatus,
  validDay,
  isMode,
  calendarRange,
  occupancy,
} from "../app/lib/owner-calendar";

test("rejects impossible dates and unknown view preferences", () => {
  assert.ok(validDay("2028-02-29"));
  for (const bad of ["2026-02-29", "2027-04-31", "2026-13-05", ["2026-01-10"]])
    assert.equal(validDay(bad), false);
  assert.equal(isMode("toString"), false);
  assert.ok(isMode("list"));
});
test("day and month show selected day, week spans year boundary", () => {
  const date = "2027-01-02";
  assert.deepEqual(calendarRange(date, "day").visible, [date]);
  assert.equal(calendarRange(date, "day").range.days.length, 7);
  assert.deepEqual(calendarRange(date, "month").visible, [date]);
  assert.equal(calendarRange(date, "month").range.days.length, 31);
  assert.equal(calendarRange(date, "week").visible[0], "2026-12-28");
});
test("pending requests and cancellations do not inflate confirmed places", () => {
  const states = [
    "CONFIRMED",
    "ABSENT",
    "ATTENDED",
    "REQUESTED",
    "CANCELED",
    "LATE",
    "DECLINED",
  ];
  assert.deepEqual(occupancy(states, true), { booked: 3, pending: 1 });
  assert.deepEqual(occupancy(states, false), { booked: 3, pending: 0 });
});

test("paused schedules keep closed, ongoing and past slots distinct", () => {
  const now = new Date("2026-01-03T10:00Z");
  const slot = {
    start: new Date(+now + 1000),
    end: new Date(+now + 2000),
    open: true,
    service: { capacity: 2 },
  };
  assert.equal(slotStatus(slot, now, 0, true), "En pausa");
  assert.equal(slotStatus(slot, now, 0, false), "Disponible");
  assert.equal(slotStatus(slot, now, 2, false), "Completo");
  assert.equal(slotStatus({ ...slot, open: false }, now, 0, true), "Cerrado");
  assert.equal(slotStatus(slot, slot.start, 0, true), "En curso");
  assert.equal(slotStatus(slot, slot.end, 0, true), "Finalizado");
});
