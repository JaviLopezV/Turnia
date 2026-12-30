// Run after a local build with Chrome, Playwright and openssl on the machine.
// node --conditions=react-server --import tsx scripts/check-booking.mjs
import assert from "node:assert/strict";
import { checkLocal } from "./check-local.mjs";

const fill = async (page, fields) => {
  for (const [key, value] of Object.entries(fields))
    await page.locator(`[name="${key}"]:visible`).fill(String(value));
};
const submit = async (page, intent, target) => {
  await page.locator(`button[value="${intent}"]:visible`).click();
  await page.waitForURL(target);
};
async function journey(
  { browser, url, prisma, messages },
  locale,
  width,
  sector,
  capacity,
  partySize,
) {
  const errors = [];
  const pageFor = async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(18000);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) =>
      route
        .request()
        .url()
        .startsWith(url + "/")
        ? route.continue()
        : route.abort(),
    );
    await page
      .context()
      .addCookies([
        { url, name: "panel-theme", value: locale === "ca" ? "dark" : "light" },
      ]);
    return page;
  };
  const capture = async (page, section) => {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      section + " overflow",
    );
    if (process.env.CAPTURE_UI === "1")
      await page.screenshot({
        animations: "disabled",
        caret: "hide",
        path: ".local/" + section + "-" + locale + ".png",
      });
  };
  const root = url + "/" + locale,
    panel = root + "/empresa",
    slug = "studio-" + locale;
  const email = slug + "@example.invalid",
    visitor = "guest-" + locale + "@example.invalid";
  const latest = (to) => messages.findLast((m) => m.to === to)?.text;
  const code = (to) => {
    const otp = latest(to)?.match(/\b\d{6}\b/);
    assert.ok(otp, "Missing code");
    return otp[0];
  };
  const password = "OnlyForTests-001";
  const owner = await pageFor(),
    guest = await pageFor();
  try {
    await owner.goto(panel + "/registro");
    await fill(owner, {
      name: "Studio Demo",
      contact: "Desk",
      email,
      password,
      slug,
    });
    await owner.locator("select[name=sector]").selectOption(sector);
    for (const box of await owner
      .locator("input[type=checkbox][required]")
      .all())
      await box.check();
    await submit(owner, "signup", /verificar\?msg=issued/);
    await fill(owner, { code: code(email) });
    await submit(owner, "activate", /msg=activated/);
    assert.ok(latest(email).includes("/reservar/" + slug));
    console.log(locale, "signup & welcome");
    await guest.goto(panel + "/acceso");
    await guest.locator('a[href$="/recuperar"]').click();
    await guest.waitForURL(panel + "/recuperar");
    await fill(guest, { email });
    await submit(guest, "recover", /restablecer\?msg=issued/);
    const replacement = password + "X";
    await fill(guest, {
      code: code(email),
      password: replacement,
      repeat: replacement,
    });
    await submit(guest, "updatePassword", /acceso\?msg=changed/);
    await owner.goto(panel);
    await owner.waitForURL(/empresa\/acceso/);
    await fill(owner, { email, password });
    await submit(owner, "login", /msg=login/);
    await fill(owner, { email, password: replacement });
    await submit(owner, "login", panel);
    console.log(locale, "reset & login");
    const tab = async (t) => owner.goto(panel + "?tab=" + t);
    await tab("perfil");
    await fill(owner, { contact: "demo@example.invalid" });
    await submit(owner, "profile", /msg=ok/);
    await tab("servicios");
    await fill(owner, {
      title: "Studio Session",
      minutes: 45,
      capacity,
      amount: "17.50",
    });
    await submit(owner, "service", /msg=ok/);
    await owner
      .locator(".summaryLine")
      .filter({ hasText: /17[.,]50/ })
      .waitFor();
    await tab("politicas");
    assert.equal(await owner.locator("input[name=show]").count(), 0);
    await owner.locator("#politicas summary").first().click();
    await fill(owner, { terms: "Studio Terms" });
    await owner.locator("input[name=ack]").check();
    await submit(owner, "policy", /msg=ok/);
    await tab("horarios");
    assert.equal(await owner.locator("select[name=professional]").count(), 0);
    const date = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    await fill(owner, { local: date + "T14:30" });
    await capture(owner, "panel-horarios");
    await submit(owner, "publish", /msg=ok/);
    await tab("compartir");
    await owner.locator(".shareQr canvas").waitFor();
    const link = await owner
      .locator(".shareGrid .shareLink a:visible")
      .evaluate((a) => a.href);
    assert.equal(link, root + "/reservar/" + slug);
    console.log(locale, "profile, service, policies, slot & link");
    await owner.goto(link + "?preview=1");
    await owner.locator(".timeGrid button:visible").click();
    assert.equal(
      await owner.locator("#confirmar button, #guestAccess").count(),
      0,
    );
    await guest.goto(link);
    assert.ok(!(await guest.content()).includes(email));
    const time = guest.locator(".timeGrid button:visible");
    await time.click();
    await capture(guest, "pagina-reservas");
    assert.match(await time.innerText(), /14:30.*45 min/);
    await guest.locator("#confirmar button").click();
    await fill(guest, { email: visitor });
    await submit(guest, "send", /msg=sent/);
    await fill(guest, { code: code(visitor) });
    await submit(guest, "verify", /#confirmar/);
    await guest
      .locator("#confirmar")
      .filter({ hasText: "Studio Terms" })
      .waitFor();
    await fill(guest, {
      name: "Demo Guest",
      ...(partySize > 1 ? { partySize } : {}),
    });
    await guest.locator("#confirmar input[name=accept]:visible").check();
    await submit(guest, "reserve", /tab=reservas.*#reservas/);
    await guest.locator(".visitCancel summary").waitFor();
    if (partySize > 1)
      await guest
        .locator(".receiptBanner")
        .filter({ hasText: partySize + " diners" })
        .waitFor();
    assert.ok(latest(visitor).includes("/reservar/" + slug + "?tab=reservas"));
    assert.ok(latest(visitor).includes("Studio Session"));
    const checkAgenda = async (state, used) => {
      await tab("turnos");
      await owner.locator(".planner .event:visible").click();
      await owner
        .locator(`dialog .reservation[data-state="${state}"]`)
        .filter({ hasText: visitor })
        .waitFor();
      await owner
        .locator("dialog .slotMeta")
        .filter({ hasText: used + "/" + capacity })
        .waitFor();
    };
    await checkAgenda("CONFIRMED", partySize);
    await capture(owner, "panel-reserva");
    await capture(guest, "mis-reservas");
    console.log(locale, "verified guest & confirmed seats", partySize);
    await guest.locator(".visitCancel summary:visible").click();
    await submit(guest, "cancel", /msg=cancelled&tab=reservas$/);
    await checkAgenda("CANCELED", 0);
    await guest.goto(link);
    await time.click();
    const row = await prisma.reservation.findFirstOrThrow({
      where: { email: visitor },
      include: { slot: { include: { service: true } } },
    });
    assert.equal(row.state, "CANCELED");
    assert.equal(row.partySize, partySize);
    assert.equal(row.slot.service.cents, 1750);
    assert.equal(row.slot.memberId, null);
    assert.equal(row.slot.service.capacity, capacity);
    assert.equal(row.slot.end - row.slot.start, 45 * 60000);
    console.log(locale, "cancelled & available again");
    const registered = "account-" + locale + "@example.invalid";
    await guest.goto(root + "/cliente?tab=signup&slug=" + slug);
    await fill(guest, { email: registered });
    await submit(guest, "signup", /tab=verify/);
    await fill(guest, { code: code(registered), name: "Demo User", password });
    await guest.locator("input[name=accept]:visible").check();
    await submit(guest, "verify", link);
    await time.click();
    assert.equal(
      await guest.locator("#confirmar input[name=name]:visible").inputValue(),
      "Demo User",
    );
    await guest.locator("#confirmar input[name=accept]:visible").check();
    await submit(guest, "reserve", /tab=reservas.*#reservas/);
    await guest.goto(root + "/cliente?tab=bookings");
    await capture(guest, "cliente");
    if (locale === "es") {
      const api = url + "/api/cron/reminders";
      const cron = () =>
        fetch(api, {
          headers: { authorization: "Bearer " + process.env.CRON_SECRET },
        });
      assert.equal((await fetch(api)).status, 401);
      const visit = await prisma.reservation.findFirstOrThrow({
        where: { email: registered },
      });
      const now = Date.now();
      await prisma.business.update({
        where: { slug },
        data: { reminders: true },
      });
      await prisma.slot.update({
        where: { id: visit.slotId },
        data: {
          start: new Date(now + 22 * 3600000),
          end: new Date(now + 22.75 * 3600000),
        },
      });
      assert.equal((await (await cron()).json()).processed, 0);
      await prisma.reservation.update({
        where: { id: visit.id },
        data: { createdAt: new Date(now - 7200000) },
      });
      const before = messages.length;
      const batches = await Promise.all([cron(), cron()]);
      assert.equal(batches[0].status, 200);
      assert.equal(batches[1].status, 200);
      assert.equal(messages.length, before + 1);
      assert.equal(messages.at(-1).to, registered);
      assert.ok(latest(registered).includes("Studio Session"));
      await prisma.slot.update({
        where: { id: row.slotId },
        data: { start: row.slot.start, end: row.slot.end },
      });
      console.log(
        "reminder authentication, eligibility and concurrent delivery",
      );
    }
    await guest.locator(".manageBooking:visible").click();
    await guest.locator(".visitCancel summary:visible").click();
    await submit(guest, "cancel", /msg=cancelled&tab=reservas$/);
    await guest.locator(".visitStatus[data-state=CANCELED]:visible").waitFor();
    await guest.goto(root + "/cliente?tab=history");
    await guest.locator(".manageBooking:visible").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      locale,
      "account activated, booked and cancelled via client area",
    );
  } catch (error) {
    for (const p of [owner, guest])
      console.log(p.url(), await p.locator(".notice").allInnerTexts());
    throw error;
  } finally {
    await owner.close();
    await guest.close();
  }
}
await checkLocal(
  async (env) => {
    for (const example of [
      ["es", 375, "Peluquería", 1, 1],
      ["ca", 768, "Yoga", 6, 1],
      ["en", 1280, "Restaurante", 8, 5],
    ])
      await journey(env, ...example);
  },
  { inbox: true },
);
