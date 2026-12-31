import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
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
    )) {
      if (name === "20261230080000_team") {
        await client.query(`
          INSERT INTO "Business" (id,slug,name,sector,contact,email,password,"sessionHash",expires,"maxActive")
            VALUES ('prior','prior','Prior','Restaurante','Office','prior@example.invalid','prior-password','prior-session',now()+interval '1 day',8);
          INSERT INTO "Service" (id,"businessId",title,minutes,capacity,cents,payment)
            VALUES ('prior-service','prior','Cena',60,6,0,'Gratis');
          INSERT INTO "Slot" (id,"businessId","serviceId",start,"end")
            VALUES ('prior-slot','prior','prior-service','2091-02-01 10:00','2091-02-01 11:00');
          INSERT INTO "Reservation" (id,"slotId",name,email,paid,"partySize",locale)
            VALUES ('prior-reservation','prior-slot','Guest','guest@prior.invalid',true,3,'ca');
        `);
      }
      await client.query(
        await readFile(`prisma/migrations/${name}/migration.sql`, "utf8"),
      );
    }
    const { prisma } = await import("../app/lib/prisma");
    const { db } = await import("../app/lib/db");
    const { reserveClass, cancelReservation, updateBookableClass } =
      await import("../app/lib/bookings");
    t.after(async () => {
      await prisma.$disconnect();
      await db.end();
    });
    await t.test("existing owner, assigned capacity and reservation survive team migrations", async () => {
      const business = await prisma.business.findUniqueOrThrow({
        where: { id: "prior" },
        include: { team: true, slots: { include: { service: true, reservations: true } } },
      });
      assert.equal(business.sessionHash, "prior-session");
      assert.ok(business.expires && business.expires > new Date());
      assert.equal(business.email, "prior@example.invalid");
      assert.equal(business.password, "prior-password");
      assert.equal(business.showProfessionals, false);
      assert.equal(business.maxActive, 8);
      assert.equal(business.team.length, 0);
      assert.equal(business.slots.length, 1);
      const [slot] = business.slots;
      assert.equal(slot.memberId, null);
      assert.equal(slot.service.capacity, 6);
      assert.equal(slot.reservations.length, 1);
      const [reservation] = slot.reservations;
      assert.equal(reservation.id, "prior-reservation");
      assert.equal(reservation.partySize, 3);
      assert.equal(reservation.paid, true);
      assert.equal(reservation.locale, "ca");
      assert.equal(reservation.state, "CONFIRMED");
    });
    await t.test("legacy sessions use the current role and reject inactive accounts", async () => {
      const { authOptions } = await import("../app/lib/auth");
      const resolveSession = authOptions.callbacks?.session;
      assert.ok(resolveSession);
      const user = await prisma.user.create({
        data: { email: "legacy-session@example.invalid", role: "SUPERADMIN" },
      });
      const resolve = async (id = user.id) => resolveSession({
        session: { user: { id, role: "SUPERADMIN" }, expires: new Date().toISOString() },
        token: { id, role: "SUPERADMIN" },
        user: { ...user, emailVerified: null },
        newSession: undefined,
        trigger: "update",
      });

      const identity = { id: user.id, name: user.name, email: user.email };
      assert.deepEqual((await resolve()).user, { ...identity, role: "SUPERADMIN" });
      await prisma.user.update({ where: { id: user.id }, data: { role: "CLIENT" } });
      assert.deepEqual((await resolve()).user, { ...identity, role: "CLIENT" });
      await prisma.user.update({ where: { id: user.id }, data: { disabled: true } });
      await assert.rejects(() => resolve(), /ACCOUNT_INACTIVE/);
      await prisma.user.update({ where: { id: user.id }, data: { disabled: false, deleted: true } });
      await assert.rejects(() => resolve(), /ACCOUNT_INACTIVE/);
      await assert.rejects(() => resolve("unknown"), /ACCOUNT_INACTIVE/);
    });
    await t.test("concurrent customer code requests respect the four-code limit per email", async () => {
      const { storeCustomerCode, digestCode } = await import("../app/lib/customer");
      const email = "customer-code@example.invalid";
      const issue = (id: string, address = email) =>
        storeCustomerCode({
          id,
          email: address,
          purpose: "signup",
          digest: digestCode(id, "123456"),
          expires: new Date(Date.now() + 600000),
        });
      const results = await Promise.all(
        Array.from({ length: 8 }, (_, i) => issue("demo-code-" + i)),
      );
      assert.equal(results.filter(Boolean).length, 4);
      assert.equal(await prisma.customerCode.count({ where: { email } }), 4);
      assert.ok(await issue("other-code", "other-code@example.invalid"));
      await prisma.customerCode.updateMany({
        where: { email },
        data: { expires: new Date(0) },
      });
      assert.ok(await issue("fresh-code"));
    });
    await t.test("restaurant bookings reserve and release seats by party size", async () => {
      const { book, change, hash } = await import("../app/lib/protection");
      const { evidence } = await import("../app/lib/legal");
      const business = await prisma.business.create({
        data: {
          name: "Test Restaurant",
          contact: "office",
          slug: "test-restaurant",
          email: "restaurant@example.invalid",
          password: "test",
          sector: "Restaurante",
        },
      });
      await prisma.legalAcceptance.create({
        data: {
          businessId: business.id,
          ...evidence("es", business.email, business),
        },
      });
      const service = await prisma.service.create({
        data: {
          businessId: business.id,
          title: "Cena",
          minutes: 60,
          capacity: 6,
          cents: 0,
          payment: "Gratis",
        },
      });
      const slot = await prisma.slot.create({
        data: {
          businessId: business.id,
          serviceId: service.id,
          start: new Date("2090-05-01T18:00Z"),
          end: new Date("2090-05-01T19:00Z"),
        },
      });
      const sessions = ["party-one", "party-two"];
      await prisma.guestAccess.createMany({
        data: sessions.map((session) => ({
          businessId: business.id,
          email: session + "@example.invalid",
          sessionHash: hash(session),
          expires: new Date(Date.now() + 60_000),
        })),
      });
      const reserve = (session: string, size?: number) =>
        book(business.id, session, slot.id, "Test", 1, "es", size);

      for (const size of [0, -1, 1.5, 7])
        assert.equal(await reserve(sessions[0], size), null);
      const attempts = await Promise.all(sessions.map((s) => reserve(s, 4)));
      const confirmed = attempts.find((r) => r !== null);
      assert.equal(attempts.filter(Boolean).length, 1);
      assert.equal(confirmed?.partySize, 4);
      const other = sessions[attempts.findIndex((r) => r === null)];
      assert.equal(await reserve(other, 3), null);
      const lastSeats = await reserve(other, 2);
      assert.equal(lastSeats?.partySize, 2);

      assert.equal((await change(business.id, confirmed!.id, "CANCELED"))?.state, "CANCELED");
      await prisma.business.update({ where: { id: business.id }, data: { review: true } });
      const pending = await reserve(sessions.find((s) => s !== other)!, 4);
      assert.equal(pending?.state, "REQUESTED");
      await change(business.id, lastSeats!.id, "CANCELED");
      const competing = await reserve(other, 3);
      assert.equal(competing?.state, "REQUESTED");
      const {
        rows: [{ pid }],
      } = await client.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
      await client.query("BEGIN");
      let approval: ReturnType<typeof change> | undefined;
      try {
        await client.query('UPDATE "Slot" SET open = false WHERE id = $1', [
          slot.id,
        ]);
        approval = change(business.id, pending!.id, "CONFIRMED");
        // Wait until approval attempts to lock the slot already being closed.
        const deadline = Date.now() + 2000;
        let waiting = false;
        while (!waiting && Date.now() < deadline) {
          const [activity] = await prisma.$queryRaw<{ waiting: boolean }[]>`
            SELECT EXISTS (
              SELECT 1 FROM pg_stat_activity
              WHERE datname = current_database()
                AND ${pid} = ANY(pg_blocking_pids(pid))
            ) AS waiting
          `;
          waiting = activity.waiting;
          if (!waiting) await delay(10);
        }
        assert.equal(waiting, true);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        await approval;
        throw error;
      }
      assert.equal(await approval, null);
      assert.equal(
        (await prisma.reservation.findUniqueOrThrow({
          where: { id: pending!.id },
        })).state,
        "REQUESTED",
      );
      await prisma.slot.update({ where: { id: slot.id }, data: { open: true } });
      assert.equal((await change(business.id, pending!.id, "CONFIRMED"))?.state, "CONFIRMED");
      assert.equal(await change(business.id, competing!.id, "CONFIRMED"), null);
      await change(business.id, pending!.id, "CANCELED");
      assert.equal((await change(business.id, competing!.id, "CONFIRMED"))?.state, "CONFIRMED");

      await prisma.business.update({ where: { id: business.id }, data: { sector: "Yoga" } });
      await change(business.id, competing!.id, "CANCELED");
      assert.equal(await reserve(other, 2), null);
      const third = await reserve(other);
      assert.equal(third?.partySize, 1);
      await change(business.id, third!.id, "CANCELED", other);
      assert.equal(await reserve(other), null, "three bookings per slot per hour, including cancellations");
    });
    await t.test("retention survives a slow database checkout on the first cron run", async () => {
      const { retention } = await import("../app/lib/privacy");
      // Occupy the local pool longer than Prisma's default transaction maxWait.
      const clients = await Promise.all(
        Array.from({ length: db.options.max }, () => db.connect()),
      );
      const release = delay(2700).then(() => {
        for (const connection of clients) connection.release();
      });
      try {
        await retention();
      } finally {
        await release;
      }
    });
    await t.test(
      "privacy exports, scoped replies, restriction and destruction",
      async () => {
        const { deadline, respond, exportData, retention, closeEmptyBusiness } =
          await import("../app/lib/privacy");
        assert.equal(
          deadline(new Date("2028-01-31T12:00Z")).toISOString(),
          "2028-02-29T12:00:00.000Z",
        );
        const email = "privacy@example.invalid";
        const profile = await prisma.customer.create({
          data: { email, name: "Demo", password: "secret-hash" },
        });
        const b = await prisma.business.create({
          data: {
            email,
            slug: "priv-test",
            sessionHash: "privacy-session",
            expires: new Date(Date.now() + 3600000),
            contact: "a",
            sector: "a",
            name: "Test",
            password: "secret-hash",
            retentionDays: 90,
            blockDays: 30,
          },
        });
        const businessId = b.id;
        const service = await prisma.service.create({
          data: {
            businessId,
            title: "a",
            minutes: 5,
            capacity: 3,
            cents: 1,
            payment: "a",
          },
        });
        const slot = await prisma.slot.create({
          data: {
            businessId,
            serviceId: service.id,
            start: new Date(0),
            end: new Date(300000),
          },
        });
        await prisma.reservation.createMany({
          data: [email, "unrelated@example.invalid"].map((email) => ({
            email,
            name: "a",
            slotId: slot.id,
          })),
        });
        const close = () =>
          closeEmptyBusiness(businessId, "secret-hash", "privacy-session");
        assert.equal(await close(), false);
        const request = await prisma.privacyRequest.create({
          data: {
            accountId: profile.id,
            sender: "cliente",
            recipient: businessId,
            email,
            kind: "access",
            message: "test",
            dueAt: deadline(new Date()),
          },
        });
        for (const [role, id] of [
          ["empresa", businessId],
          ["cliente", profile.id],
        ]) {
          const json = JSON.stringify(await exportData(role, id));
          assert.ok(json.includes(email));
          assert.equal(json.includes("unrelated@"), role === "empresa");
          assert.doesNotMatch(json, /secret-hash|sessionHash|password/);
        }
        assert.equal((await respond("other", request.id, "bad")).count, 0);
        assert.equal((await respond(null, request.id, "bad")).count, 0);
        const now = new Date();
        await retention(now);
        assert.equal(
          await prisma.reservation.count({ where: { slotId: slot.id } }),
          2,
        );
        assert.equal((await respond(businessId, request.id, "done")).count, 1);
        assert.equal(
          (await respond(businessId, request.id, "overwrite")).count,
          0,
        );
        await retention(now);
        assert.equal(
          await prisma.reservation.count({ where: { slotId: slot.id } }),
          0,
        );
        const record = await prisma.blockedRecord.findFirstOrThrow({
          where: { businessId },
        });
        await prisma.blockedRecord.update({
          where: { id: record.id },
          data: { hold: true },
        });
        await retention(record.destroyAt);
        assert.equal(
          await prisma.blockedRecord.count({ where: { businessId } }),
          1,
        );
        await prisma.blockedRecord.update({
          where: { id: record.id },
          data: { hold: false },
        });
        await retention(record.destroyAt);
        assert.equal(
          await prisma.blockedRecord.count({ where: { businessId } }),
          0,
        );
        await prisma.privacyRequest.delete({ where: { id: request.id } });
        await prisma.customer.delete({ where: { id: profile.id } });
        assert.equal(
          await closeEmptyBusiness(businessId, "secret-hash", "invalid"),
          false,
        );
        // The simulated 30-day cleanup expired the first business session.
        assert.equal(await close(), false);
        await prisma.business.update({
          where: { id: businessId },
          data: {
            sessionHash: "privacy-session",
            expires: new Date(Date.now() + 3600000),
          },
        });
        assert.equal(await close(), true);
        assert.equal(await prisma.business.count({ where: { email } }), 0);
        assert.equal(await close(), false);
        await prisma.business.delete({ where: { id: businessId } });
      },
    );
    await t.test(
      "customer verification is single-use, expires and stops at five attempts",
      async () => {
        const { consumeCode, digestCode } = await import("../app/lib/customer");
        const { hash } = await import("../app/lib/protection");
        const issue = (nonce: string, expires = new Date(Date.now() + 60000)) =>
          prisma.customerCode.create({
            data: {
              id: hash(nonce),
              email: "one@example.invalid",
              purpose: "signup",
              expires,
              digest: digestCode(nonce, "123456"),
            },
          });
        const redeem = (nonce: string, code = "123456") =>
          prisma.$transaction((tx) => consumeCode(tx, nonce, code));
        await issue("expired", new Date(0));
        assert.equal(await redeem("expired"), null);
        await issue("attempts");
        for (let i = 0; i < 5; i++)
          assert.equal(await redeem("attempts", "000000"), null);
        assert.equal(await redeem("attempts"), null);
        await issue("good");
        const result = await Promise.all([redeem("good"), redeem("good")]);
        assert.equal(result.filter(Boolean).length, 1);
      },
    );
    await t.test(
      "customer session resolves only the verified customer and is revoked on deletion",
      async () => {
        const { beginSession } = await import("../app/lib/customer");
        const { guest, hash } = await import("../app/lib/protection");
        const customer = await prisma.customer.create({
          data: {
            name: "Test",
            email: "two@example.invalid",
            password: "test",
          },
        });
        const token = await beginSession(prisma, customer.id);
        assert.equal(await guest("business", token), null);
        assert.equal(
          (await guest("business", "customer:" + token))?.email,
          customer.email,
        );
        await prisma.customerSession.update({
          where: { id: hash(token) },
          data: { expires: new Date(0) },
        });
        assert.equal(await guest("business", "customer:" + token), null);
        const another = await beginSession(prisma, customer.id);
        await prisma.customer.delete({ where: { id: customer.id } });
        assert.equal(await guest("business", "customer:" + another), null);
      },
    );
    await t.test(
      "business signup requires one valid code, password reset revokes the session",
      async () => {
        const { issueCode, redeemCode, pendingCode } =
          await import("../app/lib/business-codes");
        const { hash } = await import("../app/lib/protection");
        const email = "owner@example.invalid";
        const { legalVersion } = await import("../app/lib/legal");
        const signup = {
          version: legalVersion,
          locale: "es" as const,
          purpose: "signup" as const,
          slug: "example-owner",
          name: "Example",
          contact: "Example",
          sector: "Yoga",
          password: "test-hash",
        };
        const activate = {
          purpose: "signup" as const,
          sessionHash: "test-session",
          expires: new Date(Date.now() + 3600000),
        };
        const request = await issueCode(email, signup);
        assert.ok(request);
        assert.match(request.code, /^\d{6}$/);
        assert.equal(await issueCode(email, signup), null);
        assert.equal(await pendingCode(request.nonce, "recover"), null);
        assert.equal(await redeemCode(request.nonce, "000000", activate), null);
        assert.equal(
          await prisma.business.findUnique({ where: { email } }),
          null,
        );
        const results = await Promise.all(
          [1, 2].map(() => redeemCode(request.nonce, request.code, activate)),
        );
        assert.equal(results.filter((r) => r?.status === "created").length, 1);
        const account = await prisma.business.findUniqueOrThrow({
          where: { email },
        });
        const recover = {
          purpose: "recover" as const,
          businessId: account.id,
          version: hash(account.password),
        };
        const reset = {
          purpose: "recover" as const,
          password: "new-test-hash",
        };
        const proof = await prisma.legalAcceptance.findMany({
          where: { businessId: account.id },
        });
        assert.equal(proof.length, 1);
        assert.equal(proof[0].version, legalVersion);
        assert.equal(proof[0].signer, email);
        const first = await issueCode(email, recover);
        assert.ok(first);
        await prisma.businessCode.update({
          where: { id: hash(first.nonce) },
          data: { createdAt: new Date(Date.now() - 61000) },
        });
        const next = await issueCode(email, recover);
        assert.ok(next);
        assert.equal(
          (await redeemCode(next.nonce, next.code, reset))?.status,
          "reset",
        );
        assert.equal(await redeemCode(first.nonce, first.code, reset), null);
        const updated = await prisma.business.findUniqueOrThrow({
          where: { email },
        });
        assert.equal(updated.password, reset.password);
        assert.equal(updated.sessionHash, null);
        assert.equal(updated.expires, null);
      },
    );
    await t.test(
      "expired or exhausted codes cannot activate a business",
      async () => {
        const { issueCode, redeemCode } =
          await import("../app/lib/business-codes");
        const { legalVersion } = await import("../app/lib/legal");
        const signup = {
          version: legalVersion,
          locale: "es" as const,
          purpose: "signup" as const,
          slug: "never-created",
          name: "Example",
          contact: "Example",
          sector: "Yoga",
          password: "test-hash",
        };
        const activate = {
          purpose: "signup" as const,
          sessionHash: "never-used",
          expires: new Date(Date.now() + 3600000),
        };
        const first = await issueCode("expired@example.invalid", signup);
        assert.ok(first);
        await prisma.businessCode.updateMany({
          where: { email: "expired@example.invalid" },
          data: { expires: new Date(0) },
        });
        assert.equal(await redeemCode(first.nonce, first.code, activate), null);
        const second = await issueCode("attempts@example.invalid", signup);
        assert.ok(second);
        for (let i = 0; i < 5; i++)
          assert.equal(
            await redeemCode(second.nonce, "000000", activate),
            null,
          );
        assert.equal(
          await redeemCode(second.nonce, second.code, activate),
          null,
        );
        assert.equal(
          await prisma.business.findUnique({ where: { slug: signup.slug } }),
          null,
        );
      },
    );
    await t.test(
      "business isolation, weekly schedules and concurrent last seat",
      async (scenario) => {
        const { publish } = await import("../app/lib/agenda");
        const { evidence, legalVersion, accepts } =
          await import("../app/lib/legal");
        const [a, b] = await Promise.all(
          ["a", "b"].map((slug) =>
            prisma.business.create({
              data: {
                name: slug,
                contact: "office",
                slug,
                email: slug + "@test.local",
                password: "test",
                sector: "Yoga",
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
        const form = {
          version: legalVersion,
          usage: "yes",
          processing: "yes",
          nonMedical: "yes",
        };
        assert(accepts(form));
        for (const field of Object.keys(form))
          assert(!accepts({ ...form, [field]: "" }));
        assert.equal(await publish(a.id, service.id, local, 1, 1), "invalid");
        for (const business of [a, b])
          await prisma.legalAcceptance.create({
            data: {
              businessId: business.id,
              ...evidence("es", business.email, business),
            },
          });
        await prisma.business.update({
          where: { id: a.id },
          data: { sector: "Clínica dental" },
        });
        assert.equal(await publish(a.id, service.id, local, 1, 1), "invalid");
        await prisma.business.update({
          where: { id: a.id },
          data: { sector: "Yoga" },
        });
        assert.equal(await publish(b.id, service.id, local, 1, 1), "invalid");
        await scenario.test("owner logout only revokes the submitted session", async () => {
          const { digest, revokeOwnerSession } = await import("../app/lib/owner");
          const current = "synthetic-new-session";
          await prisma.business.update({
            where: { id: a.id },
            data: { sessionHash: digest(current), expires: new Date("2090-01-01") },
          });
          await revokeOwnerSession("synthetic-stale-session");
          assert.equal(await prisma.business.count({
            where: { id: a.id, sessionHash: digest(current), expires: { not: null } },
          }), 1);
          await revokeOwnerSession(current);
          assert.equal(await prisma.business.count({
            where: { id: a.id, sessionHash: null, expires: null },
          }), 1);
        });
        await scenario.test("weekly series rejects skipped and repeated start times atomically", async () => {
          for (const beforeChange of ["2090-03-19T02:30", "2090-10-22T02:30"]) {
            assert.equal(await publish(a.id, service.id, beforeChange, 2, 1), "clockChange");
          }
          assert.equal(await prisma.slot.count({ where: { businessId: a.id } }), 0);
        });
        assert.equal(await publish(a.id, service.id, local, 2, 2), "ok");
        assert.equal(await publish(a.id, service.id, local, 1, 1), "overlap");
        const slots = await prisma.slot.findMany({
          where: { businessId: a.id },
          orderBy: { start: "asc" },
        });
        assert.equal(slots.length, 4);
        assert.equal(slots[0].start.getUTCHours(), 8);
        const id = slots[0].id;
        const { book, challenge, verify, change, guest, hash } =
          await import("../app/lib/protection");
        await scenario.test(
          "customer session books and cancels only its own appointments",
          async () => {
            const { beginSession } = await import("../app/lib/customer");
            const customer = await prisma.customer.create({
              data: {
                name: "Test",
                email: "customer@example.invalid",
                password: "test",
              },
            });
            const session =
              "customer:" + (await beginSession(prisma, customer.id));
            const reservation = await book(
              a.id,
              session,
              slots[3].id,
              "Test",
              1,
            );
            assert(reservation);
            assert.equal(reservation.email, customer.email);
            assert.equal(
              await change(b.id, reservation.id, "CANCELED", session),
              null,
            );
            assert.equal(
              (await change(a.id, reservation.id, "CANCELED", session))?.state,
              "CANCELED",
            );
            await prisma.customer.delete({ where: { id: customer.id } });
            assert.equal(
              await book(a.id, session, slots[3].id, "Test", 1),
              null,
            );
          },
        );
        const sessions = await Promise.all(
          ["bob", "ana"].map(async (name) => {
            const ch = await challenge(a.id, name + "@test.local");
            assert(ch);
            assert.equal(await verify(b.id, ch.nonce, ch.code), null);
            const token = await verify(a.id, ch.nonce, ch.code);
            assert(token);
            assert.equal(await verify(a.id, ch.nonce, ch.code), null);
            return token;
          }),
        );
        assert.equal(await book(b.id, sessions[0], id, "Bob", 1), null);
        assert.equal(await book(a.id, "fake", id, "Bob", 1), null);
        const results = await Promise.all(
          sessions.map((session) => book(a.id, session, id, "Test", 1, "ca")),
        );
        assert.equal(results.filter(Boolean).length, 1);
        const winner = results.findIndex(Boolean);
        const client = sessions[winner];
        const r = results[winner]!;
        assert.equal(r.locale, "ca");
        assert.match(r.conditions ?? "", /^Normes v1/);
        assert.equal(await book(a.id, client, slots[1].id, "Test", 1), null);
        assert.equal(await change(b.id, r.id, "CANCELED"), null);
        assert.equal(await change(a.id, r.id, "ABSENT"), null);
        assert.equal(
          await change(a.id, r.id, "CANCELED", sessions[1 - winner]),
          null,
        );
        assert.equal(
          (await change(a.id, r.id, "CANCELED", client))?.state,
          "CANCELED",
        );
        await change(a.id, r.id, "BLOCK");
        assert.equal(await book(a.id, client, id, "Test", 1), null);
        await change(a.id, r.id, "UNBLOCK");
        await prisma.business.update({
          where: { id: a.id },
          data: { review: true, revision: 2 },
        });
        assert.equal(await book(a.id, client, id, "Test", 1), null);
        await prisma.legalAcceptance.updateMany({
          where: { businessId: a.id },
          data: { version: "obsolete" },
        });
        assert.equal(await book(a.id, sessions[0], id, "Test", 2), null);
        await prisma.legalAcceptance.updateMany({
          where: { businessId: a.id },
          data: { version: legalVersion },
        });
        const requests = await Promise.all(
          sessions.map((session) => book(a.id, session, id, "Test", 2)),
        );
        assert(requests.every((x) => x?.state === "REQUESTED"));
        const approvals = await Promise.all(
          requests.map((x) => change(a.id, x!.id, "CONFIRMED")),
        );
        assert.equal(approvals.filter(Boolean).length, 1);
        await scenario.test("unapproved requests expire at the start, confirmed visits stay until the end", async () => {
          const { currentReservations, reservationLabel } = await import("../app/lib/protection");
          const pending = requests[approvals.findIndex((r) => !r)]!;
          const { start, end } = await prisma.slot.findUniqueOrThrow({ where: { id } });
          const count = (now: Date) => prisma.reservation.count({
            where: { slotId: id, ...currentReservations(now) },
          });
          assert.equal(await count(new Date(+start - 1)), 2);
          assert.equal(await count(start), 1);
          assert.equal(await count(end), 0);
          assert.equal(reservationLabel(pending.state, start, start), "Solicitud vencida");
          assert.equal(await prisma.reservation.count({
            where: { id: pending.id, NOT: currentReservations(start) },
          }), 1);
        });
        await scenario.test(
          "absence triggers review and correcting attendance restores automatic confirmation",
          async () => {
            const i = approvals.findIndex(Boolean);
            const approved = approvals[i]!;
            await prisma.slot.update({
              where: { id },
              data: {
                start: new Date(Date.now() - 7200000),
                end: new Date(Date.now() - 3600000),
              },
            });
            const expired = requests[approvals.findIndex((r) => !r)]!;
            assert.equal(await change(a.id, expired.id, "DECLINED"), null);
            await prisma.business.update({
              where: { id: a.id },
              data: { review: false, reviewAfter: 1, revision: 3 },
            });
            assert.equal(
              (await change(a.id, approved.id, "ABSENT"))?.state,
              "ABSENT",
            );
            const pending = await book(
              a.id,
              sessions[i],
              slots[2].id,
              "Test",
              3,
            );
            assert.equal(pending?.state, "REQUESTED");
            await change(a.id, pending!.id, "DECLINED");
            await change(a.id, approved.id, "ATTENDED");
            const confirmed = await book(
              a.id,
              sessions[i],
              slots[2].id,
              "Test",
              3,
            );
            assert.equal(confirmed?.state, "CONFIRMED");
            await prisma.slot.update({
              where: { id: slots[2].id },
              data: {
                start: new Date(Date.now() + 3600000),
                end: new Date(Date.now() + 7200000),
              },
            });
            await prisma.business.update({
              where: { id: a.id },
              data: { cancelHours: 0 },
            });
            assert.equal(
              (await change(a.id, confirmed!.id, "CANCELED", sessions[i]))
                ?.state,
              "LATE",
            );
          },
        );
        const ch = await challenge(a.id, "fifth@test.local");
        assert(ch);
        for (let i = 0; i < 5; i++)
          assert.equal(await verify(a.id, ch.nonce, "000000"), null);
        assert.equal(await verify(a.id, ch.nonce, ch.code), null);
        await prisma.guestAccess.update({
          where: { sessionHash: hash(client) },
          data: { expires: new Date(0) },
        });
        assert.equal(await guest(a.id, client), null);
        assert(
          (await prisma.agendaEvent.count({ where: { businessId: a.id } })) >=
            6,
        );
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
    await t.test("platform overview enforces the current role and counts retained booking records", async () => {
      const { businessOverview, platformBusinessDetail } = await import("../app/lib/business-overview");
      const [superadmin, admin] = await Promise.all([
        prisma.user.create({ data: { email: "platform-super@example.invalid", role: "SUPERADMIN" } }),
        prisma.user.create({ data: { email: "platform-admin@example.invalid", role: "ADMIN" } }),
      ]);
      const search = { query: "sandbox overview", filter: "all", page: 1 } as const;
      const now = new Date();
      const before = await businessOverview(superadmin.id, search, now);
      assert(before);
      assert.equal(await businessOverview(admin.id, search, now), null);
      assert.equal(await businessOverview("unknown", search, now), null);
      const [configured, empty] = await Promise.all(["a", "b"].map(suffix =>
        prisma.business.create({ data: {
          name: "Sandbox overview " + suffix,
          slug: "platform-overview-" + suffix,
          sector: "Yoga",
          email: suffix + "@platform.example.invalid",
          contact: "Private contact",
          password: "synthetic",
        } }),
      ));
      const service = await prisma.service.create({ data: {
        businessId: configured.id, title: "Test", minutes: 30, capacity: 2, cents: 0, payment: "Gratis",
      } });
      await prisma.slot.create({ data: {
        businessId: configured.id, serviceId: service.id,
        start: new Date(+now + 3600000), end: new Date(+now + 5400000),
        reservations: { create: [
          { email: "one@example.invalid", name: "Pending", state: "REQUESTED" },
          { email: "two@example.invalid", name: "Confirmed", state: "CONFIRMED" },
        ] },
      } });
      await prisma.slot.create({ data: {
        businessId: configured.id, serviceId: service.id,
        start: new Date(+now - 5400000), end: new Date(+now - 3600000),
        reservations: { create: { email: "past@example.invalid", name: "Past", state: "REQUESTED" } },
      } });
      const after = await businessOverview(superadmin.id, { ...search, filter: "pending", page: 10 }, now);
      assert(after);
      assert.equal(after.registered, before.registered + 2);
      assert.equal(after.withServices, before.withServices + 1);
      assert.equal(after.withSlots, before.withSlots + 1);
      assert.equal(after.withReservations, before.withReservations + 1);
      assert.equal(after.upcomingBusinesses, before.upcomingBusinesses + 1);
      assert.equal(after.pendingBusinesses, before.pendingBusinesses + 1);
      assert.equal(after.matching, 1);
      assert.equal(after.currentPage, 1);
      assert.deepEqual(after.businesses, [{
        id: configured.id, name: configured.name, slug: configured.slug,
        sector: configured.sector, suspendedAt: null, services: 1, upcomingSlots: 1, pendingReview: true,
      }]);
      const unconfigured = await businessOverview(superadmin.id, { ...search, filter: "withoutSlots" }, now);
      assert.deepEqual(unconfigured?.businesses.map(business => business.id), [empty.id]);
      const byEmail = await businessOverview(superadmin.id, { ...search, query: "A@PLATFORM.EXAMPLE.INVALID" }, now);
      assert.equal(byEmail?.matching, 1);
      assert.equal(byEmail?.businesses[0].slug, configured.slug);
      assert.equal((await businessOverview(superadmin.id, { ...search, query: "%" }, now))?.matching, 0);
      assert.equal((await platformBusinessDetail(admin.id, configured.slug, now)).status, "forbidden");
      assert.equal((await platformBusinessDetail(superadmin.id, "missing-business", now)).status, "missing");
      const detail = await platformBusinessDetail(superadmin.id, configured.slug, now);
      assert.equal(detail.status, "ok");
      if (detail.status === "ok") {
        assert.equal(detail.business.pending, 1);
        assert.equal(detail.business.accepted, 1);
        assert.equal(detail.business.openSlots, 1);
        assert.equal(detail.business.email, configured.email);
        assert.equal(detail.business.acceptedAt, undefined);
        assert(!Object.hasOwn(detail.business, "terms"));
      }
      await prisma.user.update({ where: { id: superadmin.id }, data: { disabled: true } });
      assert.equal(await businessOverview(superadmin.id, search, now), null);
      assert.equal((await platformBusinessDetail(superadmin.id, configured.slug, now)).status, "forbidden");
      await prisma.user.update({ where: { id: superadmin.id }, data: { disabled: false, role: "ADMIN" } });
      assert.equal(await businessOverview(superadmin.id, search, now), null);
    });
    await t.test("only an active superadmin can suspend bookings, and reactivation keeps the schedule", async () => {
      const { businessOverview, setBusinessSuspension } = await import("../app/lib/business-overview");
      const { book, change, hash } = await import("../app/lib/protection");
      const { evidence } = await import("../app/lib/legal");
      const [superadmin, admin, disabled] = await prisma.$transaction([
        prisma.user.create({ data: { email: "moderator@example.invalid", role: "SUPERADMIN" } }),
        prisma.user.create({ data: { email: "moderation-admin@example.invalid", role: "ADMIN" } }),
        prisma.user.create({ data: { email: "moderation-disabled@example.invalid", role: "SUPERADMIN", disabled: true } }),
      ]);
      const business = await prisma.business.create({
        data: {
          slug: "moderation-test", name: "Moderation test", contact: "office",
          sector: "Yoga", email: "moderation-business@example.invalid", password: "synthetic",
        },
      });
      await prisma.legalAcceptance.create({
        data: { businessId: business.id, ...evidence("es", business.email, business) },
      });
      const service = await prisma.service.create({
        data: { businessId: business.id, title: "Yoga", minutes: 30, capacity: 3, cents: 0, payment: "Gratis" },
      });
      const confirmedEmail = "moderation-confirmed@example.invalid";
      const slot = await prisma.slot.create({
        data: {
          businessId: business.id, serviceId: service.id,
          start: new Date("2090-05-01T18:00Z"), end: new Date("2090-05-01T18:30Z"),
          reservations: { create: [
            { email: confirmedEmail, name: "Confirmed", state: "CONFIRMED" },
            { email: "moderation-pending@example.invalid", name: "Pending", state: "REQUESTED" },
          ] },
        },
        include: { reservations: true },
      });
      const [confirmed, pending] = ["CONFIRMED", "REQUESTED"].map(state =>
        slot.reservations.find(reservation => reservation.state === state)!,
      );
      await prisma.guestAccess.createMany({
        data: [
          { email: confirmedEmail, sessionHash: hash("moderation-cancel") },
          { email: "moderation-new@example.invalid", sessionHash: hash("moderation-book") },
        ].map(guest => ({
          ...guest, businessId: business.id, expires: new Date(Date.now() + 60000),
        })),
      });
      const reserve = () => book(business.id, "moderation-book", slot.id, "Client", business.revision);

      assert.equal(await change(business.id, confirmed.id, "CANCELED", "moderation-book"), null);
      assert.equal(await change("another-business", confirmed.id, "CANCELED", "moderation-cancel"), null);
      assert.equal(await change(business.id, confirmed.id, "PAID", "moderation-cancel"), null);
      assert.equal((await prisma.reservation.findUniqueOrThrow({ where: { id: confirmed.id } })).state, "CONFIRMED");

      const search = { query: business.slug, filter: "upcoming", page: 1 } as const;
      const before = await businessOverview(superadmin.id, search);
      assert.ok(before);
      assert.equal(before.matching, 1);
      for (const actor of [admin, disabled])
        assert.equal(await setBusinessSuspension(actor.id, business.slug, null), "forbidden");
      const duplicate = await Promise.all([
        setBusinessSuspension(superadmin.id, business.slug, null),
        setBusinessSuspension(superadmin.id, business.slug, null),
      ]);
      assert.deepEqual(duplicate.sort(), ["stale", "suspended"]);
      assert.equal(await reserve(), null);
      assert.equal(await change(business.id, pending.id, "CONFIRMED"), null);
      assert.equal((await prisma.reservation.findUniqueOrThrow({ where: { id: pending.id } })).state, "REQUESTED");
      assert.equal((await change(business.id, confirmed.id, "CANCELED", "moderation-cancel"))?.state, "CANCELED");
      const during = await businessOverview(superadmin.id, search);
      assert.equal(during?.matching, 0);
      assert.equal(during?.upcomingBusinesses, before.upcomingBusinesses - 1);
      const directory = await businessOverview(superadmin.id, { query: business.slug, filter: "suspended", page: 1 });
      assert.equal(directory?.businesses[0]?.upcomingSlots, 0);
      assert.equal(directory?.businesses[0]?.pendingReview, true);
      const { platformBusinessDetail } = await import("../app/lib/business-overview");
      const detail = await platformBusinessDetail(superadmin.id, business.slug);
      assert.equal(detail.status, "ok");
      assert.equal(detail.business.openSlots, 0);
      assert.equal(detail.business.nextSlot, undefined);
      const suspendedAt = directory?.businesses[0]?.suspendedAt;
      assert.ok(suspendedAt);
      assert.equal(await setBusinessSuspension(superadmin.id, business.slug, suspendedAt.toISOString()), "reactivated");
      assert.equal((await businessOverview(superadmin.id, search))?.matching, 1);
      assert.equal((await reserve())?.state, "CONFIRMED");
      assert.equal((await change(business.id, pending.id, "CONFIRMED"))?.state, "CONFIRMED");
      assert.equal((await prisma.slot.findUniqueOrThrow({ where: { id: slot.id } })).open, true);
      const events = await prisma.agendaEvent.findMany({
        where: { businessId: business.id, platformActorId: superadmin.id },
      });
      assert.deepEqual(events.map(event => event.action).sort(), ["BUSINESS_REACTIVATED", "BUSINESS_SUSPENDED"]);
    });
    const { sectors, isRestaurant } = await import("../app/lib/sectors");
    for (const [index, option] of sectors.entries()) {
      const sector = option === "Otro" ? "Estudio de danza" : option;
      await t.test(
        "independent booking and cancellation without staff: " + sector,
        async () => {
          const { publish } = await import("../app/lib/agenda");
          const { evidence } = await import("../app/lib/legal");
          const { book, change, hash } = await import("../app/lib/protection");
          const slug = "independent-" + index;
          const business = await prisma.business.create({
            data: {
              slug,
              name: "Studio",
              sector,
              email: slug + "@example.invalid",
              contact: "Office",
              password: "test",
            },
          });
          const businessId = business.id;
          await prisma.legalAcceptance.create({
            data: { businessId, ...evidence("es", business.email, business) },
          });
          const size = isRestaurant(sector) ? 4 : 1;
          const service = await prisma.service.create({
            data: {
              businessId,
              title: "Servicio",
              minutes: 60,
              cents: 0,
              capacity: size,
              payment: "Gratis",
            },
          });
          assert.equal(
            await publish(businessId, service.id, "2092-05-01T10:00", 1, 1),
            "ok",
          );
          const slot = await prisma.slot.findFirstOrThrow({
            where: { businessId },
          });
          assert.equal(slot.memberId, null);
          const sessions = [slug + "-a", slug + "-b"];
          await prisma.guestAccess.createMany({
            data: sessions.map((session) => ({
              email: session + "@example.invalid",
              businessId,
              sessionHash: hash(session),
              expires: new Date(Date.now() + 3600000),
            })),
          });
          const reserve = (i: number) =>
            book(
              businessId,
              sessions[i],
              slot.id,
              "Test",
              business.revision,
              ["ca", "es", "en"][index % 3],
              size,
              "any",
            );
          const first = await reserve(0);
          assert.ok(first);
          assert.equal(first.partySize, size);
          assert.equal(await reserve(1), null);
          assert.equal(
            (await change(businessId, first.id, "CANCELED", sessions[0]))
              ?.state,
            "CANCELED",
          );
          assert.ok(await reserve(1));
        },
      );
    }
    await t.test(
      "parallel professionals, reassignment and unassigned slots",
      async () => {
        const { publish } = await import("../app/lib/agenda");
        const { administer } = await import("../app/lib/team");
        const { evidence } = await import("../app/lib/legal");
        const business = await prisma.business.create({
          data: {
            name: "Studio",
            contact: "Test",
            slug: "parallel",
            sector: "Yoga",
            email: "parallel@example.invalid",
            password: "test",
            sessionHash: "parallel",
            expires: new Date(Date.now() + 3600000),
          },
        });
        const businessId = business.id;
        await prisma.legalAcceptance.create({
          data: { businessId, ...evidence("es", business.email, business) },
        });
        const service = await prisma.service.create({
          data: {
            businessId,
            title: "Yoga",
            minutes: 60,
            cents: 0,
            capacity: 3,
            payment: "Gratis",
          },
        });
        const [a, b] = await Promise.all(
          ["first", "second"].map(async (name) => {
            const email = name + "@parallel.invalid";
            const customer = await prisma.customer.create({
              data: { name, email, password: "test" },
            });
            return prisma.teamMember.create({
              data: {
                businessId,
                email,
                name,
                customerId: customer.id,
                role: "EMPLOYEE",
                permissions: [],
                expires: new Date(),
              },
            });
          }),
        );
        const create = (member?: string, time = "10:00", weeks = 1) =>
          publish(
            businessId,
            service.id,
            "2091-02-01T" + time,
            weeks,
            1,
            member,
          );
        assert.deepEqual(await Promise.all([create(a.id), create(b.id)]), [
          "ok",
          "ok",
        ]);
        assert.equal(await create(a.id, "10:30"), "overlap");
        assert.equal(await create(undefined, "10:30"), "overlap");
        assert.equal(await create("unknown", "11:00"), "invalid");
        const slot = await prisma.slot.findFirstOrThrow({
          where: { businessId, memberId: a.id },
        });
        for (const target of ["", b.id])
          assert.equal(
            await administer("parallel", businessId, "assign", target, slot.id),
            null,
          );
        assert.deepEqual(
          (
            await Promise.all([create(a.id, "11:00"), create(a.id, "11:00")])
          ).sort(),
          ["ok", "overlap"],
        );
        assert.equal(await create(undefined, "12:00"), "ok");
        assert.equal(await create(b.id, "12:30"), "overlap");
        assert.equal(await create(b.id, "14:00", 2), "ok");
        assert.equal(await prisma.slot.count({ where: { businessId } }), 6);
        const { book, hash } = await import("../app/lib/protection");
        const sessions = Array.from({ length: 7 }, (_, i) => "parallel-" + i);
        await prisma.guestAccess.createMany({
          data: sessions.map((session) => ({
            businessId,
            email: session + "@example.invalid",
            sessionHash: hash(session),
            expires: new Date(Date.now() + 3600000),
          })),
        });
        const reserve = (i: number, person: string) =>
          book(businessId, sessions[i], slot.id, "Guest", 1, "es", 1, person);
        assert.equal(await reserve(0, a.id), null);
        assert.ok(
          await administer("parallel", businessId, "visibility", "", true),
        );
        assert.equal(await reserve(0, b.id), null);
        assert.equal((await reserve(0, a.id))?.slotId, slot.id);
        const reservations = await Promise.all(
          sessions.slice(1).map((_, i) => reserve(i + 1, "any")),
        );
        assert.equal(reservations.filter(Boolean).length, 5);
        const other = await prisma.slot.findFirstOrThrow({
          where: { businessId, memberId: b.id, start: slot.start },
        });
        for (const slotId of [slot.id, other.id]) {
          assert.equal(
            await prisma.reservation.count({ where: { slotId } }),
            3,
          );
        }
        const otherBusiness = await prisma.business.create({
          data: {
            name: "Second",
            contact: "Test",
            slug: "parallel-other",
            sector: "Yoga",
            email: "other@parallel.invalid",
            password: "test",
          },
        });
        await prisma.legalAcceptance.create({
          data: {
            businessId: otherBusiness.id,
            ...evidence("es", otherBusiness.email, otherBusiness),
          },
        });
        const secondService = await prisma.service.create({
          data: {
            businessId: otherBusiness.id,
            title: "Yoga",
            minutes: 60,
            cents: 0,
            capacity: 1,
            payment: "Gratis",
          },
        });
        const staff = await prisma.teamMember.create({
          data: {
            businessId: otherBusiness.id,
            email: a.email,
            name: a.name,
            customerId: a.customerId,
            role: "MANAGER",
            permissions: ["all"],
            expires: new Date(),
          },
        });
        assert.equal(
          await publish(
            otherBusiness.id,
            secondService.id,
            "2091-02-01T10:30",
            1,
            1,
            staff.id,
          ),
          "overlap",
        );
        assert.equal(
          await publish(
            otherBusiness.id,
            secondService.id,
            "2091-02-01T12:00",
            1,
            1,
            staff.id,
          ),
          "ok",
        );
      },
    );
    await t.test(
      "team invitations and slot permissions are tenant scoped and revocable",
      async () => {
        const { administer, acceptInvite } = await import("../app/lib/team");
        const { change } = await import("../app/lib/protection");
        const expires = new Date(Date.now() + 3600000);
        const create = (slug: string) =>
          prisma.business.create({
            data: {
              slug,
              email: slug + "@example.invalid",
              name: slug,
              contact: "test",
              password: "test",
              sector: "Yoga",
              sessionHash: slug,
              expires,
            },
          });
        const a = await create("team-a"),
          b = await create("team-b");
        const email = "staff@example.invalid";
        await prisma.customer.create({
          data: {
            email,
            name: "staff",
            password: "test",
            sessions: { create: { id: "staff", expires } },
          },
        });
        const input = {
          name: "Test",
          email,
          role: "EMPLOYEE",
          permissions: ["cancel"],
        };
        assert.equal(await administer(a.slug, b.id, "invite", "", input), null);
        assert.equal(
          await administer(a.slug, a.id, "invite", "", {
            ...input,
            role: "OWNER",
          }),
          null,
        );
        assert.ok(await administer(a.slug, a.id, "invite", "", input));
        const { id } = await prisma.teamMember.findFirstOrThrow({
          where: { businessId: a.id },
        });
        assert.equal(await acceptInvite("staff", b.id, id), false);
        assert.equal(await acceptInvite("wrong", a.id, id), false);
        await prisma.teamMember.update({
          where: { id },
          data: { expires: new Date(0) },
        });
        assert.equal(await acceptInvite("staff", a.id, id), false);
        await administer(a.slug, a.id, "resend", id, null);
        assert.equal(await acceptInvite("staff", a.id, id), true);
        assert.equal(await acceptInvite("staff", a.id, id), false);
        const service = await prisma.service.create({
          data: {
            businessId: a.id,
            title: "Yoga",
            capacity: 1,
            cents: 0,
            minutes: 60,
            payment: "Gratis",
          },
        });
        const slot = await prisma.slot.create({
          data: {
            businessId: a.id,
            serviceId: service.id,
            start: expires,
            end: new Date(+expires + 3600000),
          },
        });
        const r = await prisma.reservation.create({
          data: {
            slotId: slot.id,
            name: "Guest",
            email: "guest@example.invalid",
          },
        });
        const attempt = (action = "CANCELED") =>
          change(a.id, r.id, action, undefined, "staff");
        assert.equal(await attempt(), null);
        const { setAvailability } = await import("../app/lib/team");
        const { evidence } = await import("../app/lib/legal");
        await prisma.legalAcceptance.create({
          data: { businessId: a.id, ...evidence("es", a.email, a) },
        });
        const permit = (permissions: string[]) =>
          administer(a.slug, a.id, "edit", id, { ...input, permissions });
        const { publishSlots } = await import("../app/lib/agenda");
        const form = new FormData();
        for (const [key, value] of Object.entries({
          id: service.id,
          local: "2093-05-01T10:00",
          professional: id,
          weeks: "2",
          count: "2",
        }))
          form.set(key, value);
        assert.equal(await publishSlots(a.id, form, "staff"), "invalid");
        await permit(["publish"]);
        assert.equal(await publishSlots(a.id, form, "staff"), "ok");
        assert.equal(
          await prisma.slot.count({
            where: { memberId: id, businessId: a.id },
          }),
          4,
        );
        form.delete("professional");
        form.set("local", "2093-05-01T15:00");
        assert.equal(await publishSlots(a.id, form, "staff"), "invalid");
        await permit(["publish", "all", "others"]);
        assert.equal(await publishSlots(a.id, form, "staff"), "ok");
        const { createStaffService } = await import("../app/lib/services");
        const data = {
          title: "Yoga Flow",
          minutes: "45",
          capacity: "2",
          payment: "Bizum",
          amount: "25.50",
        };
        assert.equal(await createStaffService("staff", a.id, data), false);
        await permit(["services"]);
        assert.equal(await createStaffService("staff", b.id, data), false);
        assert.equal(
          await createStaffService("staff", a.id, { ...data, amount: "-1" }),
          false,
        );
        assert.equal(await createStaffService("staff", a.id, data), true);
        assert.equal(
          (
            await prisma.service.findFirstOrThrow({
              where: { businessId: a.id, title: data.title },
            })
          ).cents,
          2550,
        );
        assert.ok(await permit(["all", "cancel", "availability", "payments"]));
        assert.equal(await attempt(), null);
        assert.equal(await attempt("PAID"), null);
        assert.equal(
          await setAvailability("staff", a.id, slot.id, false),
          false,
        );
        assert.ok(
          await permit([
            "all",
            "others",
            "cancel",
            "availability",
            "payments",
            "blocks",
          ]),
        );
        assert.equal(
          await setAvailability("staff", a.id, slot.id, false),
          true,
        );
        assert.equal(
          await setAvailability("staff", b.id, slot.id, true),
          false,
        );
        assert.equal(await setAvailability("staff", a.id, slot.id, true), true);
        assert.equal((await attempt("PAID"))?.paid, true);
        assert.equal((await attempt("UNPAID"))?.paid, false);
        assert.ok(await attempt("BLOCK"));
        assert.ok(await attempt("UNBLOCK"));
        const events = await prisma.agendaEvent.findMany({
          where: { reservationId: r.id },
        });
        assert.equal(events.length, 4);
        assert.ok(
          events.every((e) => e.actor === id && !e.detail.includes("@")),
        );
        await administer(a.slug, a.id, "edit", id, input);
        assert.equal(
          await administer(b.slug, b.id, "assign", id, slot.id),
          null,
        );
        assert.equal(
          await administer(a.slug, a.id, "edit", id, {
            ...input,
            serviceIds: ["unknown"],
          }),
          null,
        );
        assert.ok(await administer(a.slug, a.id, "assign", id, slot.id));
        assert.equal(await attempt("PAID"), null);
        await administer(a.slug, a.id, "disable", id, null);
        assert.equal(await attempt(), null);
        await administer(a.slug, a.id, "enable", id, null);
        await administer(a.slug, a.id, "edit", id, {
          ...input,
          permissions: [],
        });
        assert.equal(await attempt(), null);
        await administer(a.slug, a.id, "edit", id, input);
        assert.equal((await attempt())?.state, "CANCELED");
        assert.equal(
          (
            await prisma.agendaEvent.findFirstOrThrow({
              where: { reservationId: r.id },
            })
          ).actor,
          id,
        );
      },
    );
    await t.test(
      "ownership requires current owner code and authenticated recipient",
      async () => {
        const {
          startTransfer,
          authorizeTransfer,
          takeOwnership,
          pendingTransfers,
          cancelTransfer,
        } = await import("../app/lib/ownership");
        const { hash } = await import("../app/lib/protection");
        const bcrypt = await import("bcryptjs");
        const expires = new Date(Date.now() + 3600000);
        const business = await prisma.business.create({
          data: {
            email: "before@transfer.invalid",
            slug: "transfer",
            sector: "Yoga",
            contact: "Office",
            name: "Transfer",
            password: "before",
            sessionHash: "current",
            googleId: "previous",
            expires,
          },
        });
        const businessId = business.id;
        const email = "after@transfer.invalid";
        const customer = await prisma.customer.create({
          data: {
            email,
            name: "New",
            password: "test",
            sessions: { create: { id: "recipient", expires } },
          },
        });
        const member = await prisma.teamMember.create({
          data: {
            businessId,
            customerId: customer.id,
            email,
            name: "New",
            role: "MANAGER",
            permissions: [],
            expires,
          },
        });
        const request = () => startTransfer(businessId, member.id, "current");
        assert.equal(await startTransfer(businessId, member.id, "wrong"), null);
        const expired = await request();
        assert.ok(expired);
        await prisma.businessCode.update({
          where: { id: hash(expired.nonce) },
          data: { expires: new Date(0) },
        });
        assert.equal(
          await authorizeTransfer(
            businessId,
            member.id,
            "current",
            expired.nonce,
            expired.code,
          ),
          false,
        );
        const first = await request();
        assert.ok(first);
        assert.equal(
          await authorizeTransfer(
            businessId,
            member.id,
            "current",
            first.nonce,
            "bad",
          ),
          false,
        );
        assert.equal(
          await authorizeTransfer(
            businessId,
            member.id,
            "current",
            first.nonce,
            first.code,
          ),
          true,
        );
        assert.equal(await cancelTransfer(businessId, "wrong"), false);
        assert.equal(await cancelTransfer(businessId, "current"), true);
        assert.deepEqual(await pendingTransfers(customer.id), []);
        await prisma.businessCode.update({
          where: { id: hash(first.nonce) },
          data: { createdAt: new Date(0) },
        });
        const issued = await request();
        assert.ok(issued);
        const approve = () =>
          authorizeTransfer(
            businessId,
            member.id,
            "current",
            issued.nonce,
            issued.code,
          );
        assert.equal(await approve(), true);
        assert.equal(await approve(), false);
        const [offer] = await pendingTransfers(customer.id);
        assert.ok(offer);
        const accept = (session: string) =>
          takeOwnership(
            session,
            businessId,
            member.id,
            offer.offer,
            "local-test-credential",
          );
        assert.equal(await accept("wrong"), false);
        assert.equal(
          (
            await prisma.business.findUniqueOrThrow({
              where: { id: businessId },
            })
          ).email,
          business.email,
        );
        assert.equal(await accept("recipient"), true);
        assert.equal(await accept("recipient"), false);
        const current = await prisma.business.findUniqueOrThrow({
          where: { id: businessId },
        });
        assert.equal(current.email, email);
        assert.equal(current.sessionHash, null);
        assert.equal(current.googleId, null);
        assert.equal(
          await bcrypt.compare("local-test-credential", current.password),
          true,
        );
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
