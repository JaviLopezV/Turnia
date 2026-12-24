import test from "node:test";
import assert from "node:assert/strict";
import {
  businessReport,
  reportCsv,
  localYear,
} from "../app/lib/business-report";

test("Madrid months, customer deduplication and service ranking", () => {
  const start = new Date("2025-12-31T23:00:00Z");
  assert.equal(localYear(start), 2026);
  const row = (
    state: string,
    id = "A",
    date = start,
    email = "a@example.org",
    partySize = 1,
  ) => ({
    state,
    email,
    partySize,
    slot: { start: date, service: { id, title: id } },
  });
  const rows = [
    row("ATTENDED", "A", start, "a@example.org", 4),
    row("ABSENT", "B"),
    row("CONFIRMED", "B", new Date("2026-03-31T22:00:00Z"), "b@example.org"),
    row("LATE", "A", start, "a@example.org", 7),
    row("CANCELED"),
    row("REQUESTED"),
    row("DECLINED"),
  ];
  const report = businessReport(rows, 0);
  assert.deepEqual(report.period, [3, 2, 1, 1, 1, 2]);
  assert.deepEqual(report.months[0], businessReport(rows, 1).period);
  assert.deepEqual(report.months[3], [1, 1, 0, 0, 0, 0]);
  assert.equal(report.services[0].name, "B");
  assert.deepEqual(businessReport(rows, 2).services, []);
  const restaurant = businessReport(rows, 1, true);
  assert.deepEqual(restaurant.period, [2, 1, 1, 1, 1, 2, 5]);
  assert.deepEqual(restaurant.months[0], restaurant.period);
  assert.equal(restaurant.months[3][6], 1);
  assert.deepEqual(
    restaurant.services.map((service) => service.values[6]),
    [4, 1],
  );
});
test("CSV escapes service names and neutralizes spreadsheet formulas", () => {
  assert.equal(reportCsv([["=1+1", 'a;"b', 3]]), '\uFEFF"\'=1+1";"a;""b";"3"');
});
