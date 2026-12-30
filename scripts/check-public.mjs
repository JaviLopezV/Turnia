// Run after a local build, like check-booking.mjs. No external navigation.
import assert from "node:assert/strict";
import { checkLocal } from "./check-local.mjs";
import { agendaText } from "../app/lib/agenda-language.ts";

await checkLocal(async ({ browser, url }) => {
  const page = await browser.newPage();
  page.setDefaultTimeout(9000);
  const errors = [],
    links = new Set();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) =>
    route
      .request()
      .url()
      .startsWith(url + "/")
      ? route.continue()
      : route.abort(),
  );
  for (const locale of ["es", "ca", "en"]) {
    const t = agendaText(locale);
    const demo = page.locator("#como-funciona");
    const click = (name) =>
      demo.getByRole("button", { name: t(name), exact: true }).click();
    for (const path of ["", "/ayuda"]) {
      const response = await page.goto(url + "/" + locale + path);
      assert.equal(response.status(), 200);
      assert.equal(await page.locator("html").getAttribute("lang"), locale);
      await page.locator("#main-content").waitFor();
      for (const link of await page
        .locator("a[href]")
        .evaluateAll((as) => as.map((a) => a.href))) {
        const href = new URL(link);
        if (href.origin !== url) continue;
        if (href.hash && href.pathname === new URL(page.url()).pathname)
          assert.equal(await page.locator(href.hash).count(), 1, href.hash);
        links.add(href.pathname);
      }
      for (const width of [375, 768, 1280]) {
        await page.setViewportSize({ width, height: 860 });
        for (const theme of ["light", "dark"]) {
          const toggle = page.locator(".panelTheme:visible").first();
          if (
            (await page.locator("html").getAttribute("data-panel-theme")) !==
            theme
          )
            await toggle.click();
          await page.locator("html[data-panel-theme=" + theme + "]").waitFor();
          if (!path) {
            await click("Reiniciar demo");
            await click("Soy un negocio");
            await demo.locator("input[name=time]").fill("16:45");
            await click("Publicar un turno");
            const added = demo.locator("li").filter({ hasText: "16:45" });
            await added.waitFor();
            await click("Reservar como cliente");
            await click("Simular reserva");
            await click("Ver en el negocio");
            await added.filter({ hasText: "Dani T." }).waitFor();
            assert.equal(
              await added.locator("progress").getAttribute("value"),
              "1",
            );
            await click("Cancelar reserva");
            await demo
              .getByText(t("Reserva cancelada. Plaza liberada."))
              .waitFor();
            assert.equal(
              await added.locator("progress").getAttribute("value"),
              "0",
            );
            await click("Reiniciar demo");
            await added.waitFor({ state: "detached" });
          } else {
            const items = page.locator("main details");
            assert.ok((await items.count()) >= 18);
            await items.evaluateAll((nodes) =>
              nodes.forEach((n) => (n.open = true)),
            );
            await page
              .getByText(t("¿Necesito configurar un equipo?"))
              .waitFor();
          }
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            path + " " + width,
          );
          if (
            process.env.CAPTURE_UI === "1" &&
            locale === "es" &&
            theme === "dark"
          ) {
            if (!path) {
              await click("Soy un negocio");
              await demo.locator("input[name=time]").scrollIntoViewIfNeeded();
            }
            await page.screenshot({
              path: ".local/" + (path ? "help" : "demo") + width + ".png",
              animations: "disabled",
            });
          }
          console.log(locale, width, theme, path || "demo");
        }
      }
    }
  }
  for (const path of links) {
    const r = await fetch(url + path, { redirect: "manual" });
    assert.ok(
      r.status === 200 || [307, 308].includes(r.status),
      path + " " + r.status,
    );
    await r.body?.cancel();
  }
  assert.deepEqual(errors, []);
  console.log("Local links:", links.size);
});
