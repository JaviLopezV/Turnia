import { z } from "zod";

export const MAX_IMPORT_BYTES = 512 * 1024;
export const MAX_IMPORT_USERS = 500;
const schema = z
  .array(
    z
      .object({
        email: z
          .string()
          .trim()
          .email()
          .max(254)
          .transform((v) => v.toLowerCase()),
        name: z.string().trim().max(200).optional(),
        notes: z.string().trim().max(5000).optional(),
        role: z.enum(["CLIENT", "ADMIN", "SUPERADMIN"]).default("CLIENT"),
        disabled: z.boolean().default(false),
        availableClasses: z.number().int().min(0).max(2147483647).default(0),
        availablePrivateClasses: z
          .number()
          .int()
          .min(0)
          .max(2147483647)
          .default(0),
      })
      .strict(),
  )
  .min(1)
  .max(MAX_IMPORT_USERS);

export function parseUserImport(text: string, actorRole: string) {
  if (actorRole !== "ADMIN" && actorRole !== "SUPERADMIN")
    return { ok: false as const, error: "unauthorized" as const };
  let json: unknown;
  try {
    json = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    return { ok: false as const, error: "invalidJson" as const };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success)
    return {
      ok: false as const,
      error: "invalidFields" as const,
      details: parsed.error.issues
        .slice(0, 10)
        .map((i) =>
          i.path
            .map((p, index) =>
              index === 0 && typeof p === "number" ? p + 1 : String(p),
            )
            .join("."),
        )
        .join(", "),
    };
  if (actorRole === "ADMIN" && parsed.data.some((u) => u.role === "SUPERADMIN"))
    return { ok: false as const, error: "unauthorized" as const };
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const user of parsed.data) {
    if (seen.has(user.email)) duplicates.push(user.email);
    seen.add(user.email);
  }
  if (duplicates.length)
    return {
      ok: false as const,
      error: "duplicates" as const,
      details: duplicates.slice(0, 10).join(", "),
    };
  return { ok: true as const, users: parsed.data };
}
