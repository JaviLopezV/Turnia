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
  ) => ({ state, email, slot: { start: date, service: { id, title: id } } });
  const rows = [
    row("ATTENDED"),
    row("ABSENT", "B"),
    row("CONFIRMED", "B", new Date("2026-03-31T22:00:00Z"), "b@example.org"),
    row("LATE"),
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
});
test("CSV escapes service names and neutralizes spreadsheet formulas", () => {
  assert.equal(reportCsv([["=1+1", 'a;"b', 3]]), '\uFEFF"\'=1+1";"a;""b";"3"');
});
