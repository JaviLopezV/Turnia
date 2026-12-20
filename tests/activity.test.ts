import test from "node:test";
import assert from "node:assert/strict";
import { profile } from "../app/lib/business-profile";
import { allowedBusiness, sectors } from "../app/lib/sectors";

const business = { name: "Estudio Sur", contact: "Tienda", sector: "Otro" };
test("custom activity is stored as the public sector", () => {
  const data = profile.parse({
    ...business,
    customSector: "  Estudio de cerámica ",
  });
  assert.deepEqual(data, { ...business, sector: "Estudio de cerámica" });
  assert.ok(allowedBusiness({ ...data, slug: "estudio-sur" }));
  for (const sector of sectors.filter((s) => s !== "Otro")) {
    assert.equal(
      profile.parse({ ...business, sector, customSector: "ignored" }).sector,
      sector,
    );
  }
});
test("custom activity requires a specific non-medical description", () => {
  for (const customSector of [
    undefined,
    "  ",
    "Otro",
    "123",
    "Clínica dental",
    "Fisioterapia",
    "a".repeat(91),
  ]) {
    assert.equal(
      profile.safeParse({ ...business, customSector }).success,
      false,
    );
    if (customSector)
      assert.equal(
        allowedBusiness({
          ...business,
          sector: customSector,
          slug: "estudio-sur",
        }),
        false,
      );
  }
});
