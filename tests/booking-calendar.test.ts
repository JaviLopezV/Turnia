import { test } from "node:test";
import assert from "node:assert/strict";
import { localSlot, period } from "../app/lib/booking-calendar";
import { calendarEvent } from "../app/lib/calendar-event";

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

test("calendar exports UTC times and folds UTF-8 lines without losing characters", () => {
  const business = "Estudi " + "🍃".repeat(36);
  const ics = calendarEvent({
    id: "reservation-id",
    createdAt: new Date("2026-03-26T14:00:00Z"),
    start: new Date("2026-03-29T01:30:00Z"),
    end: new Date("2026-03-29T02:30:00Z"),
    title: "Ceràmica, grup; A\\B\nPrimera sessió",
    business,
  });
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  for (const line of ics.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75);
  const lines = ics.replace(/\r\n /g, "").split("\r\n");
  assert.ok(lines.includes("UID:reservation-id@bookmyhour"));
  assert.ok(lines.includes("DTSTAMP:20260326T140000Z"));
  assert.ok(lines.includes("DTSTART:20260329T013000Z"));
  assert.ok(lines.includes("DTEND:20260329T023000Z"));
  assert.ok(lines.includes("SUMMARY:Ceràmica\\, grup\\; A\\\\B\\nPrimera sessió · " + business));
});
