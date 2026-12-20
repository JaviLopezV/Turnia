import { z } from "zod";
import { sectors, nonMedical, validActivity } from "./sectors";

const label = z.string().trim().min(2).max(90);
export const profile = z
  .object({
    name: label.refine(nonMedical),
    contact: label,
    sector: z.enum(sectors),
    customSector: z.string().optional(),
  })
  .transform(({ sector, customSector, ...fields }) => ({
    ...fields,
    sector: sector === "Otro" ? customSector : sector,
  }))
  .pipe(
    z.object({
      name: label,
      contact: label,
      sector: label.refine(validActivity),
    }),
  );
