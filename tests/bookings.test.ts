import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import EmbeddedPostgres from "embedded-postgres";
import {
  balanceField,
  cancellationError,
  overlaps,
} from "../app/lib/booking-rules";

async function freePort() {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(address && typeof address !== "string");
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return address.port;
}

test(
  "booking rules and PostgreSQL concurrency",
  { timeout: 120000 },
  async (t) => {
    // Always create an isolated database. Never use the project's DATABASE_URL.
    const port = await freePort();
    const databaseDir = await mkdtemp(join(tmpdir(), "pilates-booking-tests-"));
    const pg = new EmbeddedPostgres({
      databaseDir,
      port,
      user: "postgres",
      password: "test",
      persistent: false,
      onLog: () => {},
      onError: () => {},
    });
    await pg.initialise();
    await pg.start();
    t.after(() => pg.stop());
    process.env.DATABASE_URL = `postgresql://postgres:test@localhost:${port}/postgres`;
    const client = pg.getPgClient();
    await client.connect();
    t.after(() => client.end());
    const migrations = (await readdir("prisma/migrations"))
      .filter((n) => /^\d/.test(n))
      .sort();
    for (const name of migrations.slice(
      0,
      migrations.indexOf("20260906120000_typed_booking_credits"),
    ))
      await client.query(
        await readFile(`prisma/migrations/${name}/migration.sql`, "utf8"),
      );
    await client.query(`INSERT INTO "User" (id,email,"updatedAt","availableClasses") VALUES ('legacy','legacy@test.local',now(),5);
    INSERT INTO "ClassSession" (id,title,type,"startsAt","endsAt","updatedAt") VALUES ('legacy','Legacy private','PRIVADA',now() + interval '7 days',now() + interval '7 days 1 hour',now());
    INSERT INTO "Booking" (id,"sessionId","userId") VALUES ('legacy','legacy','legacy');`);
    for (const name of migrations.slice(
      migrations.indexOf("20260906120000_typed_booking_credits"),
    ))
      await client.query(
        await readFile(`prisma/migrations/${name}/migration.sql`, "utf8"),
      );
    const { prisma } = await import("../app/lib/prisma");
    const { db } = await import("../app/lib/db");
    const { reserveClass, cancelReservation, updateBookableClass } =
      await import("../app/lib/bookings");
    t.after(async () => {
      await prisma.$disconnect();
      await db.end();
    });
    await t.test(
      "business isolation, weekly schedules and concurrent last seat",
      async () => {
        const { book, publish } = await import("../app/lib/agenda");
        const [a, b] = await Promise.all(
          ["a", "b"].map((slug) =>
            prisma.business.create({
              data: {
                name: slug,
                contact: "office",
                slug,
                email: slug + "@test.local",
                password: "test",
                sector: "Otro",
              },
            }),
          ),
        );
        const service = await prisma.service.create({
          data: {
            businessId: a.id,
            title: "Consulta",
            capacity: 1,
            cents: 1500,
            payment: "En el centro",
            minutes: 30,
          },
        });
        const local = "2090-05-01T10:00";
        assert.equal(await publish(b.id, service.id, local, 1, 1), false);
        assert.equal(await publish(a.id, service.id, local, 2, 2), true);
        assert.equal(await publish(a.id, service.id, local, 1, 1), false);
        const slots = await prisma.slot.findMany({ orderBy: { start: "asc" } });
        assert.equal(slots.length, 4);
        assert.equal(slots[0].start.getUTCHours(), 8);
        const id = slots[0].id;
        assert.equal(await book(b.slug, id, "Bob", "bob@test.local"), false);
        const results = await Promise.all(
          ["bob", "ana"].map((name) =>
            book(a.slug, id, name, name + "@test.local"),
          ),
        );
        assert.equal(results.filter(Boolean).length, 1);
      },
    );
    const future = new Date(Date.now() + 7 * 86400000);
    let index = 0;
    const user = (common = 5, privateCredits = 5) =>
      prisma.user.create({
        data: {
          email: `test${++index}@test.local`,
          availableClasses: common,
          availablePrivateClasses: privateCredits,
        },
      });
    const session = (
      type: "COMUN" | "PRIVADA" = "COMUN",
      offset = 0,
      capacity = 10,
    ) =>
      prisma.classSession.create({
        data: {
          title: "Test",
          type,
          capacity,
          startsAt: new Date(+future + offset),
          endsAt: new Date(+future + offset + 3600000),
        },
      });
    const rejected = (results: PromiseSettledResult<unknown>[]) =>
      results.filter((r) => r.status === "rejected");

    await t.test(
      "migration preserves legacy balances and refunds original wallet",
      async () => {
        const u = await prisma.user.findUniqueOrThrow({
          where: { id: "legacy" },
        });
        assert.equal(u.availableClasses, 5);
        assert.equal(u.availablePrivateClasses, 0);
        assert.equal(
          (
            await prisma.classSession.findUniqueOrThrow({
              where: { id: "legacy" },
            })
          ).type,
          "PRIVADA",
        );
        await cancelReservation("legacy", { userId: "legacy", isAdmin: false });
        const after = await prisma.user.findUniqueOrThrow({
          where: { id: "legacy" },
        });
        assert.equal(after.availableClasses, 6);
        assert.equal(after.availablePrivateClasses, 0);
      },
    );
    await t.test(
      "separate wallets, insufficient balance, cancellation and reactivation",
      async () => {
        const u = await user(2, 0),
          c = await session("PRIVADA");
        await assert.rejects(reserveClass(c.id, u.id), /NO_CLASSES/);
        await prisma.user.update({
          where: { id: u.id },
          data: { availablePrivateClasses: 1 },
        });
        const b = await reserveClass(c.id, u.id);
        assert.equal(b.creditType, "PRIVADA");
        assert.equal(
          (await prisma.user.findUniqueOrThrow({ where: { id: u.id } }))
            .availableClasses,
          2,
        );
        await cancelReservation(b.id, { userId: u.id, isAdmin: false });
        assert.equal((await reserveClass(c.id, u.id)).id, b.id);
        const after = await prisma.user.findUniqueOrThrow({
          where: { id: u.id },
        });
        assert.equal(after.availableClasses, 2);
        assert.equal(after.availablePrivateClasses, 0);
      },
    );
    await t.test(
      "overlapping classes rejected; back-to-back classes allowed",
      async () => {
        const u = await user(),
          a = await session(),
          b = await session("PRIVADA", 1800000),
          c = await session("COMUN", 3600000);
        await reserveClass(a.id, u.id);
        await assert.rejects(reserveClass(b.id, u.id), /OVERLAPPING_CLASS/);
        await reserveClass(c.id, u.id);
      },
    );
    await t.test(
      "simultaneous requests cannot overbook the last seat",
      async () => {
        const c = await session("COMUN", 0, 1),
          users = await Promise.all([user(), user(), user(), user()]);
        const results = await Promise.allSettled(
          users.map((u) => reserveClass(c.id, u.id)),
        );
        assert.equal(rejected(results).length, 3);
        assert.equal(
          await prisma.booking.count({
            where: { sessionId: c.id, status: "ACTIVE" },
          }),
          1,
        );
        const balances = await prisma.user.aggregate({
          where: { id: { in: users.map((u) => u.id) } },
          _sum: { availableClasses: true },
        });
        assert.equal(balances._sum.availableClasses, 19);
      },
    );
    await t.test(
      "simultaneous overlapping reservations for one client",
      async () => {
        const u = await user(),
          a = await session(),
          b = await session("PRIVADA", 1800000);
        const results = await Promise.allSettled([
          reserveClass(a.id, u.id),
          reserveClass(b.id, u.id, true),
        ]);
        assert.equal(rejected(results).length, 1);
        assert.equal(
          await prisma.booking.count({
            where: { userId: u.id, status: "ACTIVE" },
          }),
          1,
        );
      },
    );
    await t.test(
      "duplicate booking and cancellation requests charge/refund once",
      async () => {
        const u = await user(),
          c = await session();
        const results = await Promise.allSettled(
          Array.from({ length: 4 }, () => reserveClass(c.id, u.id)),
        );
        assert.equal(rejected(results).length, 3);
        const b = await prisma.booking.findUniqueOrThrow({
          where: { sessionId_userId: { sessionId: c.id, userId: u.id } },
        });
        assert.equal(
          (await prisma.user.findUniqueOrThrow({ where: { id: u.id } }))
            .availableClasses,
          4,
        );
        await Promise.all(
          Array.from({ length: 4 }, () =>
            cancelReservation(b.id, { userId: u.id, isAdmin: false }),
          ),
        );
        assert.equal(
          (await prisma.user.findUniqueOrThrow({ where: { id: u.id } }))
            .availableClasses,
          5,
        );
      },
    );
    await t.test(
      "simultaneous non-overlapping reservations cannot overspend",
      async () => {
        const u = await user(1),
          a = await session(),
          b = await session("COMUN", 7200000);
        assert.equal(
          rejected(
            await Promise.allSettled([
              reserveClass(a.id, u.id),
              reserveClass(b.id, u.id),
            ]),
          ).length,
          1,
        );
        assert.equal(
          (await prisma.user.findUniqueOrThrow({ where: { id: u.id } }))
            .availableClasses,
          0,
        );
      },
    );
    await t.test(
      "cancellation authorization, 24h rule and admin exception",
      async () => {
        const u = await user(),
          other = await user(),
          c = await session();
        const b = await reserveClass(c.id, u.id);
        await assert.rejects(
          cancelReservation(b.id, { userId: other.id, isAdmin: false }),
          /FORBIDDEN/,
        );
        await prisma.classSession.update({
          where: { id: c.id },
          data: { startsAt: new Date(Date.now() + 3600000) },
        });
        await assert.rejects(
          cancelReservation(b.id, { userId: u.id, isAdmin: false }),
          /TOO_LATE_TO_CANCEL/,
        );
        await cancelReservation(b.id, { isAdmin: true });
        const now = new Date();
        assert.equal(cancellationError(new Date(+now + 86400000), now), null);
        assert.equal(
          cancellationError(new Date(+now + 86400000 - 1), now),
          "TOO_LATE_TO_CANCEL",
        );
        assert.equal(cancellationError(now, now, true), "PAST_CLASS");
      },
    );
    await t.test(
      "inactive users and classes already started cannot be booked",
      async () => {
        const u = await user(),
          c = await session();
        await prisma.user.update({
          where: { id: u.id },
          data: { disabled: true },
        });
        await assert.rejects(reserveClass(c.id, u.id), /USER_INACTIVE/);
        await prisma.classSession.update({
          where: { id: c.id },
          data: { startsAt: new Date(Date.now() - 1) },
        });
        await assert.rejects(reserveClass(c.id, u.id), /PAST_CLASS/);
      },
    );
    await t.test(
      "class edits preserve wallets, capacity and client schedules",
      async () => {
        const u = await user(),
          another = await user(),
          a = await session(),
          b = await session("COMUN", 7200000);
        await reserveClass(a.id, u.id);
        await reserveClass(a.id, another.id);
        await reserveClass(b.id, u.id);
        await assert.rejects(
          updateBookableClass(a.id, { ...a, type: "PRIVADA" }),
          /TYPE_HAS_BOOKINGS/,
        );
        await assert.rejects(
          updateBookableClass(a.id, { capacity: 1 }),
          /CAPACITY_BELOW_BOOKINGS/,
        );
        await assert.rejects(
          updateBookableClass(a.id, {
            ...a,
            startsAt: b.startsAt,
            endsAt: b.endsAt,
          }),
          /OVERLAPPING_CLASS/,
        );
        await updateBookableClass(a.id, {
          ...a,
          title: "Updated",
          capacity: 12,
        });
      },
    );
    await t.test("interval boundaries and wallet selection", () => {
      const a = { startsAt: new Date(0), endsAt: new Date(100) };
      assert.equal(
        overlaps(a, { startsAt: new Date(100), endsAt: new Date(200) }),
        false,
      );
      assert.equal(
        overlaps(a, { startsAt: new Date(99), endsAt: new Date(200) }),
        true,
      );
      assert.equal(
        overlaps(a, { startsAt: new Date(10), endsAt: new Date(20) }),
        true,
      );
      assert.equal(balanceField("PRIVADA"), "availablePrivateClasses");
      assert.equal(balanceField("COMUN"), "availableClasses");
    });
  },
);
