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
      "Google business registration keeps customer identity separate and checks email authority",
      async () => {
        const {
          beginBusinessGoogle,
          pendingBusinessGoogle,
          registerBusinessGoogle,
          ownerSession,
        } = await import("../app/lib/business-google");
        const { legalVersion } = await import("../app/lib/legal");
        const { closeEmptyBusiness } = await import("../app/lib/privacy");
        const email = "workspace@example.invalid",
          googleId = "subject-workspace";
        const profile = await prisma.customer.create({
          data: { email, googleId, name: "Demo", password: "unused" },
        });
        const signup = {
          version: legalVersion,
          locale: "es" as const,
          purpose: "signup" as const,
          slug: "google-test",
          name: "Studio",
          contact: "Office",
          sector: "Yoga",
          password: "unused",
        };
        const session = ownerSession("demo-google");
        const external = await beginBusinessGoogle(email, googleId);
        assert.equal(external?.kind, "signup");
        const unverified = await pendingBusinessGoogle(external.token);
        assert(unverified);
        assert.equal(
          await registerBusinessGoogle(unverified, signup, session),
          null,
        );
        const start = await beginBusinessGoogle(
          email,
          googleId,
          "example.invalid",
        );
        assert.equal(start?.kind, "signup");
        const ticket = await pendingBusinessGoogle(start.token);
        assert(ticket);
        assert.equal(
          (await registerBusinessGoogle(ticket, signup, session))?.status,
          "created",
        );
        assert.equal(await pendingBusinessGoogle(start.token), null);
        assert.equal(
          await registerBusinessGoogle(ticket, signup, session),
          null,
        );
        const business = await prisma.business.findUniqueOrThrow({
          where: { googleId },
          include: { acceptances: true },
        });
        assert.equal(business.acceptances[0].version, legalVersion);
        assert.equal(await beginBusinessGoogle(email, "other-google"), null);
        assert.equal(
          await beginBusinessGoogle("other@example.invalid", googleId),
          null,
        );
        assert.equal(
          await closeEmptyBusiness(
            business.id,
            signup.password,
            session.sessionHash,
          ),
          true,
        );
        assert.equal(
          await prisma.business.findUnique({ where: { googleId } }),
          null,
        );
        assert.equal(
          (await prisma.customer.findUniqueOrThrow({ where: { googleId } })).id,
          profile.id,
        );
      },
    );
    await t.test(
      "link requires current password and fresh ticket, then rotates business session",
      async () => {
        const {
          beginBusinessGoogle,
          pendingBusinessGoogle,
          linkBusinessGoogle,
          ownerSession,
        } = await import("../app/lib/business-google");
        const bcrypt = await import("bcryptjs");
        const email = "owner-link@example.invalid",
          googleId = "subject-link";
        const password = await bcrypt.hash("only-for-testing", 4);
        const account = await prisma.business.create({
          data: {
            email,
            password,
            slug: "test-link",
            name: "Demo",
            sector: "Yoga",
            contact: "Office",
          },
        });
        const session = ownerSession("test-login");
        const expired = await beginBusinessGoogle(email, googleId);
        assert.equal(expired?.kind, "link");
        const stale = await pendingBusinessGoogle(expired.token);
        assert(stale);
        await prisma.businessCode.update({
          where: { id: stale.id },
          data: { expires: new Date(0) },
        });
        assert.equal(
          await linkBusinessGoogle(stale, "only-for-testing", session),
          false,
        );
        const start = await beginBusinessGoogle(email, googleId);
        assert.equal(start?.kind, "link");
        const ticket = await pendingBusinessGoogle(start.token);
        assert(ticket);
        assert.equal(
          await linkBusinessGoogle(ticket, "wrong-password", session),
          false,
        );
        assert.equal(
          (
            await prisma.business.findUniqueOrThrow({
              where: { id: account.id },
            })
          ).googleId,
          null,
        );
        assert.equal(
          await linkBusinessGoogle(ticket, "only-for-testing", session),
          true,
        );
        assert.equal(
          await linkBusinessGoogle(ticket, "only-for-testing", session),
          false,
        );
        const login = await beginBusinessGoogle(email, googleId);
        assert.equal(login?.kind, "login");
        const result = await prisma.business.findUniqueOrThrow({
          where: { googleId },
        });
        assert.equal(result.sessionHash, ownerSession(login.token).sessionHash);
        assert.equal(result.password, password);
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
        const { publish, previewSchedule } = await import("../app/lib/agenda");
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
        assert.equal(await publish(a.id, service.id, local, 1, 1), false);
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
        assert.equal(await publish(a.id, service.id, local, 1, 1), false);
        await prisma.business.update({
          where: { id: a.id },
          data: { sector: "Yoga" },
        });
        assert.equal(await publish(b.id, service.id, local, 1, 1), false);
        assert.equal(
          await previewSchedule(b.id, service.id, local, 1, 1),
          false,
        );
        const preview = await previewSchedule(a.id, service.id, local, 2, 2);
        assert(preview);
        assert.equal(preview.length, 4);
        assert.equal(
          await prisma.slot.count({ where: { businessId: a.id } }),
          0,
        );
        assert.equal(await publish(a.id, service.id, local, 2, 2), true);
        assert.equal(
          await previewSchedule(a.id, service.id, local, 1, 1),
          false,
        );
        assert.equal(await publish(a.id, service.id, local, 1, 1), false);
        const slots = await prisma.slot.findMany({ orderBy: { start: "asc" } });
        assert.equal(slots.length, 4);
        assert.deepEqual(
          slots.map((s) => s.start),
          preview,
        );
        assert.equal(slots[0].start.getUTCHours(), 8);
        const { searchBusinesses, searchText } =
          await import("../app/lib/business-search");
        await scenario.test(
          "business search scopes public data, filters unavailable slots and accepts links",
          async () => {
            const find = (q: string, free = false, at = new Date()) =>
              searchBusinesses("viewer", "es", q, free, 1, at);
            assert.equal(
              searchText("https://bookmyhour.example/es/reservar/norte?slot=1"),
              "norte",
            );
            assert.deepEqual(await find("inexistente-xyz"), {
              total: 0,
              items: [],
            });
            const hit = (await find("YÓGA consulta", true)).items.find(
              (item) => item.slug === a.slug,
            );
            assert.equal(hit?.slot, slots[0].id);
            assert.deepEqual(Object.keys(hit ?? {}).sort(), [
              "favorite",
              "name",
              "sector",
              "slot",
              "slug",
              "start",
              "title",
            ]);
            assert.equal(
              (await find("office")).items.some((item) => item.slug === a.slug),
              false,
            );
            assert.equal(
              (await find("Yoga")).items.some((item) => item.slug === b.slug),
              false,
            );
            const later = new Date("2091-01-01");
            assert.equal(
              (await find("Yoga", true, later)).items.some(
                (item) => item.slug === a.slug,
              ),
              false,
            );
            assert.equal(
              (await find("Yoga", false, later)).items.find(
                (item) => item.slug === a.slug,
              )?.slot,
              null,
            );
          },
        );
        const id = slots[0].id;
        const { businessClients, clientHistory } =
          await import("../app/lib/business-clients");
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
            const summary = (await businessClients(a.id)).find(
              (c) => c.email === customer.email,
            );
            assert.equal(summary?.channel, "Cliente registrado");
            assert.equal(summary?.total, 1);
            assert.equal(summary?.next?.getTime(), slots[3].start.getTime());
            assert.equal(await clientHistory(b.id, reservation.id, 1), null);
            assert.equal(
              (await clientHistory(a.id, reservation.id, 1))?.count,
              1,
            );
            assert.equal((await businessClients(b.id)).length, 0);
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
        assert.equal(
          (
            await searchBusinesses("viewer", "es", "Consulta", true, 1)
          ).items.find((item) => item.slug === a.slug)?.slot,
          slots[1].id,
        );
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
        const blocked = (await businessClients(a.id)).find(
          (c) => c.email === r.email,
        );
        assert.equal(blocked?.channel, "Invitado");
        assert.equal(blocked?.blocked, true);
        assert.equal(blocked?.canceled, 1);
        assert.equal(blocked?.next, null);
        assert.equal(await change(b.id, r.id, "UNBLOCK"), null);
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
            const before = await clientHistory(a.id, approved.id, 1);
            assert.equal(before?.summary.missed, 1);
            assert.equal(before?.summary.pending, 0);
            await change(a.id, approved.id, "ATTENDED");
            const after = await clientHistory(a.id, approved.id, 1);
            assert.equal(after?.summary.email, approved.email);
            assert.equal(after?.summary.visits, 1);
            assert.equal(after?.summary.missed, 0);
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
