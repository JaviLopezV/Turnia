import { test } from "node:test";
import assert from "node:assert/strict";
import {
  changeDemoBooking,
  demoAvailability,
  demoBusinesses,
  demoSchedule,
  extraSlot,
} from "../app/lib/booking-demo";

test("the public booking consumes capacity in the same schedule and cancellation releases it", () => {
  for (const { capacity } of demoBusinesses) {
    const slot = demoSchedule[1];
    const booking = changeDemoBooking(capacity, null, {
      type: "book",
      slotId: slot.id,
    });
    assert.deepEqual(booking, { slotId: slot.id, status: "confirmed" });
    assert.equal(demoAvailability(capacity, slot, booking), capacity - 1);
    assert.equal(
      changeDemoBooking(capacity, booking, {
        type: "book",
        slotId: demoSchedule[2].id,
      }),
      booking,
    );
    const cancelled = changeDemoBooking(capacity, booking, { type: "cancel" });
    assert.deepEqual(cancelled, { slotId: slot.id, status: "cancelled" });
    assert.equal(demoAvailability(capacity, slot, cancelled), capacity);
    assert.equal(
      changeDemoBooking(capacity, cancelled, { type: "cancel" }),
      cancelled,
    );
    assert.deepEqual(
      changeDemoBooking(capacity, cancelled, { type: "book", slotId: slot.id }),
      booking,
    );
  }
});

test("full and nonexistent slots cannot be booked", () => {
  assert.equal(
    changeDemoBooking(1, null, { type: "book", slotId: demoSchedule[0].id }),
    null,
  );
  assert.equal(
    changeDemoBooking(8, null, { type: "book", slotId: "unknown" }),
    null,
  );
});

test("group booking changes only the selected slot in the current visitor's demo", () => {
  const group = demoBusinesses.find(({ capacity }) => capacity > 1)!;
  const [first, second] = demoSchedule;
  const before = demoAvailability(group.capacity, first, null);
  const booking = changeDemoBooking(group.capacity, null, {
    type: "book",
    slotId: first.id,
  });
  assert.equal(demoAvailability(group.capacity, first, booking), before - 1);
  assert.equal(demoAvailability(group.capacity, second, booking), group.capacity);
  assert.equal(demoAvailability(group.capacity, first, null), before);
  const cancelled = changeDemoBooking(group.capacity, booking, { type: "cancel" });
  assert.equal(demoAvailability(group.capacity, first, cancelled), before);
});

test("the business publishes a slot before it becomes bookable in the demo", () => {
  const action = { type: "book", slotId: "published" } as const;
  assert.equal(changeDemoBooking(1, null, action), null);
  const booking = changeDemoBooking(1, null, action, true);
  assert.equal(booking?.status, "confirmed");
  assert.equal(demoAvailability(1, extraSlot, booking), 0);
  const cancelled = changeDemoBooking(1, booking, { type: "cancel" }, true);
  assert.equal(demoAvailability(1, extraSlot, cancelled), 1);
});
