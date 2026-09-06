export const CANCELLATION_NOTICE_MS = 24 * 60 * 60 * 1000;
export function overlaps(
  a: { startsAt: Date; endsAt: Date },
  b: { startsAt: Date; endsAt: Date },
) {
  return a.startsAt < b.endsAt && a.endsAt > b.startsAt;
}
export function cancellationError(startsAt: Date, now: Date, isAdmin = false) {
  if (startsAt <= now) return "PAST_CLASS";
  if (!isAdmin && startsAt.getTime() - now.getTime() < CANCELLATION_NOTICE_MS)
    return "TOO_LATE_TO_CANCEL";
  return null;
}
export function balanceField(type: string) {
  return type === "PRIVADA" ? "availablePrivateClasses" : "availableClasses";
}
