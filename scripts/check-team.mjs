// Local smoke test. Run after npm run build with Chrome and Playwright available.
// node --conditions=react-server --import tsx scripts/check-team.mjs
import { createRequire } from "node:module";
import { createServer } from "node:net";
async function freePort() {
  const listener = createServer();
  await new Promise((resolve, reject) =>
    listener.on("error", reject).listen(0, "127.0.0.1", resolve),
  );
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  return port;
}
const root = process.cwd();
const load = createRequire(root + "/package.json");
const fs = load("fs"),
  assert = load("assert/strict");
const { chromium } = load("playwright");
const { spawn } = load("child_process");
const hash = (s) => load("crypto").createHash("sha256").update(s).digest("hex");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const httpPort = await freePort();
  const url = "http://127.0.0.1:" + httpPort;
  const port = await freePort();
  // Isolated Upstash REST stub for the limiter. No credentials or external requests.
  const limiter = load("node:http").createServer((req, res) => {
    req.resume();
    res.setHeader("Content-Type", "application/json");
    const result = { result: 1 };
    setTimeout(
      () =>
        res.end(
          JSON.stringify(req.url.includes("pipeline") ? [result] : result),
        ),
      80,
    );
  });
  const redisPort = await freePort();
  await new Promise((resolve) =>
    limiter.listen(redisPort, "127.0.0.1", resolve),
  );
  limiter.unref();
  Object.assign(process.env, {
    NODE_ENV: "production",
    BOOKMYHOUR_OWNERSHIP_TRANSFER: "disabled",
    DATABASE_URL: "postgresql://postgres:test@127.0.0.1:" + port + "/postgres",
    SMTP_HOST: "",
    SMTP_USER: "",
    SMTP_PASS: "",
    UPSTASH_REDIS_REST_URL: "http://127.0.0.1:" + redisPort,
    UPSTASH_REDIS_REST_TOKEN: "local",
    NEXT_PUBLIC_SITE_URL: url,
    NEXT_TELEMETRY_DISABLED: "1",
  });
  load("@next/env").loadEnvConfig(root);
  const Embedded = load("embedded-postgres").default;
  const pg = new Embedded({
    databaseDir: fs.mkdtempSync(load("os").tmpdir() + "/bmh-ui-"),
    port,
    user: "postgres",
    password: "test",
    persistent: false,
    onLog: () => {},
    onError: () => {},
  });
  await pg.initialise();
  await pg.start();
  let server, browser, prisma, db, client;
  try {
    client = pg.getPgClient();
    await client.connect();
    for (const name of fs
      .readdirSync("prisma/migrations")
      .filter((n) => /^\d/.test(n))
      .sort())
      await client.query(
        fs.readFileSync("prisma/migrations/" + name + "/migration.sql", "utf8"),
      );
    ({ prisma } = load("./app/lib/prisma.ts"));
    ({ db } = load("./app/lib/db.ts"));
    const { evidence } = load("./app/lib/legal.ts");
    const expires = new Date(Date.now() + 3600000);
    const b = await prisma.business.create({
      data: {
        name: "Studio Demo",
        slug: "studio-demo",
        contact: "Test",
        sector: "Yoga",
        email: "demo@example.invalid",
        password: "test",
        sessionHash: hash("demo-owner"),
        expires,
        showProfessionals: true,
      },
    });
    const businessId = b.id;
    await prisma.legalAcceptance.create({
      data: { businessId, ...evidence("es", b.email, b) },
    });
    const service = await prisma.service.create({
      data: {
        businessId,
        title: "Yoga Basic",
        minutes: 60,
        cents: 0,
        capacity: 1,
        payment: "Gratis",
      },
    });
    const start = new Date(Date.now() + 3 * 86400000);
    for (const name of ["Ana", "Bea"]) {
      const email = name.toLowerCase() + "@example.invalid";
      const c = await prisma.customer.create({
        data: {
          name,
          email,
          password: "test",
          sessions: { create: { id: hash(name), expires } },
        },
      });
      const m = await prisma.teamMember.create({
        data: {
          businessId,
          email,
          name,
          customerId: c.id,
          role: name === "Ana" ? "EMPLOYEE" : "MANAGER",
          permissions:
            name === "Ana"
              ? []
              : [
                  "all",
                  "availability",
                  "publish",
                  "payments",
                  "names",
                  "others",
                  "reports",
                  "services",
                ],
          expires,
        },
      });
      const slot = await prisma.slot.create({
        data: {
          businessId,
          serviceId: service.id,
          memberId: m.id,
          start,
          end: new Date(+start + 3600000),
        },
      });
      await prisma.reservation.create({
        data: {
          slotId: slot.id,
          name: "Hidden Guest",
          email: "hidden@example.invalid",
          state: "REQUESTED",
        },
      });
    }
    const visitor = await prisma.customer.create({
      data: {
        name: "Visitor",
        email: "visitor@example.invalid",
        password: "test",
        sessions: { create: { id: hash("Visitor"), expires } },
      },
    });
    await prisma.customerFavorite.create({
      data: { customerId: visitor.id, businessId },
    });
    const { startTransfer, authorizeTransfer } = load("./app/lib/ownership.ts");
    const ana = await prisma.teamMember.findFirstOrThrow({
      where: { name: "Ana" },
    });
    const bea = await prisma.teamMember.findFirstOrThrow({
      where: { name: "Bea" },
    });
    const second = await prisma.business.create({
      data: {
        slug: "studio-two",
        name: "Studio Two",
        sector: "Yoga",
        contact: "Office",
        email: "two@example.invalid",
        password: "test",
      },
    });
    const secondMember = await prisma.teamMember.create({
      data: {
        businessId: second.id,
        customerId: ana.customerId,
        name: "Ana",
        email: ana.email,
        role: "MANAGER",
        permissions: ["all", "availability"],
        expires,
      },
    });
    const secondService = await prisma.service.create({
      data: {
        businessId: second.id,
        title: "Second studio class",
        minutes: 60,
        capacity: 1,
        cents: 0,
        payment: "Gratis",
      },
    });
    await prisma.slot.create({
      data: {
        businessId: second.id,
        memberId: secondMember.id,
        serviceId: secondService.id,
        start: new Date(+start + 7200000),
        end: new Date(+start + 10800000),
      },
    });
    const issued = await startTransfer(b.id, ana.id, hash("demo-owner"));
    assert.ok(
      await authorizeTransfer(
        b.id,
        ana.id,
        hash("demo-owner"),
        issued.nonce,
        issued.code,
      ),
    );
    server = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        String(httpPort),
      ],
      { stdio: "inherit" },
    );
    await wait(1800);
    assert.equal(server.exitCode, null);
    browser = await chromium.launch({ channel: "chrome", headless: true });
    for (const width of [375, 1280]) {
      const context = await browser.newContext({
        viewport: { width, height: 860 },
      });
      await context.route("**/*", (r) =>
        r
          .request()
          .url()
          .startsWith(url + "/")
          ? r.continue()
          : r.abort(),
      );
      const page = await context.newPage();
      page.setDefaultTimeout(4500);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      for (const locale of ["es", "ca", "en"]) {
        for (const [path, key, value, selector] of [
          [
            "equipo?admin=1",
            "agenda-owner",
            "demo-owner",
            ".businessTabs a[aria-current]",
          ],
          [
            "empresa?tab=politicas",
            "agenda-owner",
            "demo-owner",
            "input[name=show]",
          ],
          [
            "empresa?tab=turnos",
            "agenda-owner",
            "demo-owner",
            ".planner .event",
          ],
          [
            "cliente?tab=favorites",
            "turnia-customer",
            "Visitor",
            ".favoriteBusiness a",
          ],
          [
            "cliente",
            "turnia-customer",
            "Ana",
            ".accountTabs a[href$='/equipo']",
          ],
          [
            "empresa?tab=horarios",
            "agenda-owner",
            "demo-owner",
            "select[name=professional]",
          ],
          ["equipo", "turnia-customer", "Ana", ".planner .event"],
          ["equipo", "turnia-customer", "Bea", ".planner .event"],
          ["reservar/studio-demo", "", "", 'select:has(option:text-is("Ana"))'],
        ]) {
          await context.clearCookies();
          if (key) await context.addCookies([{ name: key, value, url }]);
          const response = await page.goto(url + "/" + locale + "/" + path);
          assert.equal(response.status(), 200);
          await page.locator(selector).first().waitFor({ state: "attached" });
          if (!key) {
            await page.locator(selector).selectOption({ label: "Ana" });
            const time = page
              .locator(".timeGrid button")
              .filter({ hasText: "Ana" });
            await time.click();
            await page
              .locator("#confirmar")
              .filter({ hasText: "Ana" })
              .waitFor();
            assert.equal(
              await page
                .locator(".timeGrid button")
                .filter({ hasText: "Bea" })
                .count(),
              0,
            );
            assert.equal(
              await page
                .locator(selector)
                .locator("option:checked")
                .innerText(),
              "Ana",
            );
          }
          if (path === "cliente?tab=favorites") {
            assert.equal(await page.locator("a[href$='/equipo']").count(), 0);
            await page.locator(selector).first().click();
            await page.locator(".customerBooking .bookingIntro").waitFor();
            assert.equal(await page.locator(".accountTabs").count(), 1);
            await page
              .locator('select:has(option:text-is("Ana"))')
              .selectOption({ label: "Ana" });
            await page
              .locator(".timeGrid button")
              .filter({ hasText: "Ana" })
              .click();
            await page.locator("#confirmar").waitFor();
            assert.equal(
              await page.locator("#confirmar input[name=name]").inputValue(),
              "Visitor",
            );
          }
          if (path === "empresa?tab=turnos") {
            await page
              .locator(".planner .tools select")
              .first()
              .selectOption({ label: "Ana" });
            assert.equal(await page.locator(".event").count(), 1);
            await page.locator(".event").click();
            const assign = page.locator('button[value="assign"]');
            await assign.waitFor();
            await page
              .locator("dialog select[name=id]")
              .selectOption({ label: "Bea" });
            page.once("dialog", (d) => d.accept());
            await assign.click();
            await page.locator("dialog [role=alert]").waitFor();
            assert.equal(
              await page.locator("dialog select[name=id]").inputValue(),
              bea.id,
            );
          }
          if (path === "equipo") {
            const manager = value === "Bea";
            assert.equal(await page.locator(".event").count(), manager ? 2 : 1);
            assert.equal(await page.locator("button[value=take]").count(), 0);
            assert.equal(
              await page.locator('a[href*="view=reports"]').count(),
              manager ? 1 : 0,
            );
            assert.equal(
              await page.locator('a[href*="view=publish"]').count(),
              manager ? 1 : 0,
            );
            await page.locator(".event").first().click();
            await page.locator("dialog[open]").waitFor();
            assert.equal(
              await page.locator("button[value=close]").count(),
              manager ? 1 : 0,
            );
            const html = await page.content();
            assert.equal(html.includes("Hidden Guest"), manager);
            assert.ok(
              !html.includes("hidden@example.invalid") &&
                !html.includes("Second studio class"),
            );
            await page.keyboard.press("Escape");
            if (!manager) {
              await page
                .getByRole("link", { name: "Studio Two", exact: true })
                .click();
              await page
                .locator(".event")
                .filter({ hasText: "Second studio class" })
                .waitFor();
              await page.reload();
              await page.locator(".event").click();
              await page.locator("button[value=close]").waitFor();
              await page.keyboard.press("Escape");
              await page
                .getByRole("link", { name: "Studio Demo", exact: true })
                .click();
              await page
                .locator(".event")
                .filter({ hasText: service.title })
                .waitFor();
              await page.goto(url + "/" + locale + "/equipo?report=" + bea.id);
              assert.equal(await page.locator(".reportStats").count(), 0);
            } else {
              await page.locator('a[href*="view=publish"]').click();
              await page.locator("button[value=publish]").waitFor();
              await page.locator('a[href*="view=services"]').click();
              await page.locator("input[name=title]").waitFor();
              await page.locator('a[href*="view=reports"]').click();
              await page.locator(".reportStats").waitFor();
              assert.equal(await page.locator("a[download]").count(), 0);
              await page.goto(
                url + "/" + locale + "/equipo?business=" + second.id,
              );
              assert.ok(
                !(await page.content()).includes("Second studio class"),
              );
            }
          }
          if (path.includes("admin")) {
            assert.equal(
              await page
                .locator(
                  "button[value=request],button[value=revoke],button[value=approve]",
                )
                .count(),
              0,
            );
            await page.locator("button.publishSlots").click();
            const invite = page.locator("dialog[open]");
            await invite.locator('select[name="role"]').selectOption("MANAGER");
            const custom = invite.locator("fieldset details");
            assert.equal(await custom.getAttribute("open"), null);
            await custom.locator("summary").click();
            assert.ok(await custom.locator('input[value="all"]').isChecked());
            assert.ok(
              !(await custom.locator('input[value="payments"]').isChecked()),
            );
            await custom.locator("summary").click();
            await page.keyboard.press("Escape");
            assert.equal(
              await page
                .locator(
                  'button[value="absence"], button[value="removeAbsence"]',
                )
                .count(),
              0,
            );
            assert.equal(await page.locator("button[value=assign]").count(), 0);
            await page.locator('a[href*="view=activity"]').click();
            await page.locator("select[name=actor]").waitFor();
          }
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          );
          console.log(locale, width, path, overflow);
          assert.ok(overflow <= 1);
        }
      }
      await prisma.teamMember.update({
        where: { id: bea.id },
        data: { permissions: bea.permissions.concat("exportCsv") },
      });
      await context.clearCookies();
      await context.addCookies([
        { name: "turnia-customer", value: "Bea", url },
      ]);
      await page.goto(url + "/es/equipo?report=" + bea.id);
      assert.equal(await page.locator("a[download]").count(), 1);
      await prisma.teamMember.update({
        where: { id: bea.id },
        data: { permissions: bea.permissions },
      });
      if (width === 1280) {
        await context.clearCookies();
        await context.addCookies([
          { name: "agenda-owner", value: "demo-owner", url },
        ]);
        await page.goto(url + "/es/equipo?admin=1");
        await page.locator("button.publishSlots").click();
        await page.locator("dialog[open] input[name=name]").fill("Visitor");
        await page
          .locator("dialog[open] input[name=email]")
          .fill(visitor.email);
        await page.locator("button[value=invite]").click();
        await page.locator("button[value=invite][aria-busy=true]").waitFor();
        await page.waitForURL(/view=invitations/);
        await page.getByText("Guardado, pero falló el correo").waitFor();
        const invitation = await prisma.teamMember.findFirstOrThrow({
          where: { email: visitor.email },
        });
        await context.clearCookies();
        await context.addCookies([
          { name: "turnia-customer", value: "Visitor", url },
        ]);
        await page.goto(url + "/es/cliente");
        await page.locator("a[href$='/equipo']").click();
        await page.locator("button[value=accept]").click();
        await page.locator(".planner").waitFor();
        assert.equal(await page.locator(".event").count(), 0);
        await prisma.teamMember.update({
          where: { id: invitation.id },
          data: { enabled: false },
        });
        await page.goto(url + "/es/equipo");
        await page.waitForURL("**/es/cliente");
        assert.equal(await page.locator("a[href$='/equipo']").count(), 0);
        await page.goto(url + "/es/cliente?tab=favorites");
        await page.locator(".favoriteBusiness a").first().click();
        await page
          .locator('select:has(option:text-is("Ana"))')
          .selectOption({ label: "Ana" });
        await page
          .locator(".timeGrid button")
          .filter({ hasText: "Ana" })
          .click();
        await page.locator("#confirmar input[name=accept]").check();
        await page.locator("button[value=reserve]").click();
        await page.waitForURL(/tab=reservas/);
        await page.locator(".customerBooking .visitCancel").first().waitFor();
        const reservation = await prisma.reservation.findFirstOrThrow({
          where: { email: visitor.email },
          include: { slot: true },
        });
        assert.equal(reservation.slot.memberId, ana.id);
      }
      if (width === 1280) {
        await context.clearCookies();
        await context.addCookies([
          { name: "turnia-customer", value: "Bea", url },
        ]);
        await page.goto(url + "/es/equipo");
        await page.locator("button.addSlot").last().click();
        await page.locator("dialog input[name=time]").fill("09:00");
        await page
          .locator("dialog select[name=professional]")
          .selectOption({ label: "Bea" });
        await page.locator("dialog button[type=submit]").click();
        await page.locator("dialog[open]").waitFor({ state: "detached" });
        const added = await prisma.slot.findFirstOrThrow({
          where: { businessId, memberId: bea.id, start: { not: start } },
        });
        await context.clearCookies();
        await context.addCookies([
          { name: "agenda-owner", value: "demo-owner", url },
        ]);
        await page.goto(url + "/es/empresa?tab=turnos#turno-" + added.id);
        await page
          .locator("dialog select[name=id]")
          .selectOption({ label: "Ana" });
        page.once("dialog", (d) => d.accept());
        await page.locator("button[value=assign]").click();
        await page.getByText("Turno actualizado").waitFor();
        assert.equal(
          (await prisma.slot.findUniqueOrThrow({ where: { id: added.id } }))
            .memberId,
          ana.id,
        );
        await page.goto(url + "/es/equipo?admin=1&view=activity");
        await page
          .locator("tbody")
          .filter({ hasText: service.title })
          .waitFor();
        console.log(
          "Verified invitation, revocation, booking, publishing, assignment and history",
        );
      }
      assert.deepEqual(errors, []);
      await context.close();
    }
  } finally {
    await browser?.close();
    server?.kill();
    await prisma?.$disconnect();
    await db?.end();
    await client?.end();
    await pg.stop();
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 1100));
  process.exitCode = 1;
});
