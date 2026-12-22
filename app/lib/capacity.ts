export const salon = ["09:00", "13:00", "40", "10", "1"];
export const group = ["17:00", "20:00", "50", "10", "8"];

function minutes(value: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN;
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}

export function capacity(values: string[]) {
  const [from, to, ...numbers] = values;
  if (numbers.length !== 3 || !numbers.every((s) => /^\d{1,4}$/.test(s)))
    return null;
  const [duration, gap, seats] = numbers.map(Number);
  const start = minutes(from),
    end = minutes(to);
  if (!(end > start) || !duration || !seats) return null;
  // Only leave a gap between consecutive sessions.
  const count = Math.floor((end - start + gap) / (duration + gap));
  const slots = Array.from(
    { length: count },
    (_, i) => start + i * (duration + gap),
  );
  return {
    slots,
    duration,
    total: count * seats,
    remaining: end - start - count * duration - Math.max(0, count - 1) * gap,
  };
}
