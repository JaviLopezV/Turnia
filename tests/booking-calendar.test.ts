import { test } from "node:test";
import assert from "node:assert/strict";
import { localSlot, period } from "../app/lib/booking-calendar";

test("Madrid dates respect midnight and the spring clock change", () => {
  assert.deepEqual(localSlot(new Date("2026-03-28T23:30:00Z")), {
    date: "2026-03-29",
    time: "00:30",
  });
  assert.deepEqual(localSlot(new Date("2026-03-29T01:30:00Z")), {
    date: "2026-03-29",
    time: "03:30",
  });
  assert.equal(period("2026-03-29", "Día").next, "2026-03-30");
});
test("weeks begin on Monday across years", () => {
  const week = period("2027-01-03", "Semana");
  assert.equal(week.first, "2026-12-28");
  assert.equal(week.next, "2027-01-04");
  assert.equal(week.days.length, 7);
  assert.equal(week.offset, 0);
});
test("month navigation includes leap days and starts in the right column", () => {
  const month = period("2028-02-29", "Mes");
  assert.equal(month.days.length, 29);
  assert.equal(month.offset, 1);
  assert.equal(month.previous, "2028-01-01");
  assert.equal(month.next, "2028-03-01");
  assert.equal(period("2026-12-31", "Mes").next, "2027-01-01");
});

test("demo uses the chosen Madrid weekday, lead time and weekly recurrence", async () => {
  const { demoDates } = await import("../app/lib/demo-calendar");
  const now = Date.parse("2026-03-24T08:00:00Z");
  assert.deepEqual(demoDates(now, "Martes", "10:30", 2, 1), [
    "2026-03-24",
    "2026-03-31",
  ]);
  assert.deepEqual(demoDates(now, "Martes", "10:30", 1, 2), ["2026-03-31"]);
  assert.deepEqual(
    demoDates(Date.parse("2026-12-31T22:00:00Z"), "Viernes", "09:00", 2, 24),
    ["2027-01-08", "2027-01-15"],
  );
});
