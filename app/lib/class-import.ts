import { z } from "zod";

export const MAX_CLASS_IMPORT_BYTES = 512 * 1024;
export const MAX_IMPORT_CLASSES = 500;
const dateTime = z.string().datetime({ offset: true });
const schema = z
  .array(
    z
      .object({
        title: z.string().trim().min(1).max(200),
        type: z.enum(["COMUN", "PRIVADA"]),
        startsAt: dateTime,
        endsAt: dateTime,
        capacity: z.number().int().min(1).max(2147483647),
        instructor: z.string().trim().max(200).optional(),
        notes: z.string().trim().max(5000).optional(),
      })
      .strict(),
  )
  .min(1)
  .max(MAX_IMPORT_CLASSES);

function madridDay(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function parseClassImport(
  text: string,
  actorRole: string,
  now = new Date(),
) {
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
  const sessions = parsed.data.map((s) => ({
    ...s,
    startsAt: new Date(s.startsAt),
    endsAt: new Date(s.endsAt),
  }));
  const seen = new Set<string>();
  for (const [index, session] of sessions.entries()) {
    const details = String(index + 1);
    if (
      session.endsAt <= session.startsAt ||
      madridDay(session.startsAt) !== madridDay(session.endsAt)
    )
      return { ok: false as const, error: "invalidSchedule" as const, details };
    if (madridDay(session.startsAt) < madridDay(now))
      return { ok: false as const, error: "pastDay" as const, details };
    const key = JSON.stringify([
      session.title,
      session.type,
      session.startsAt.toISOString(),
      session.endsAt.toISOString(),
    ]);
    if (seen.has(key))
      return { ok: false as const, error: "duplicates" as const, details };
    seen.add(key);
  }
  return { ok: true as const, sessions };
}
