import { z } from "zod";
import { sectors, nonMedical } from "./sectors";

const label = z.string().trim().min(2).max(90);
export const profile = z.object({
  name: label.refine(nonMedical),
  contact: label,
  sector: z.enum(sectors),
});
