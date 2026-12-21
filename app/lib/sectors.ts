export const sectors = [
  "Gimnasio",
  "Escuela de música",
  "Estudio de pilates",
  "Peluquería",
  "Barbería",
  "Academia",
  "Fotografía",
  "Taller",
  "Yoga",
  "Otro",
] as const;

export function nonMedical(value: string) {
  const text = value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  return !/(?:^|[^a-z])(?:clinic|dental|dentist|odont|ortodon|fisiot|fisio|physio|psic|psyc|medic|metg|sanitari|salut\b|salud\b|terap|therap|hospital|pediatr|diagnos|cirug|quirurg|farmac|podolog|pacient|patient|infermer|enfermer|rehabilit|nutricion|nutricio|dietist|optometr|oftalm|dermat|ginecol|cardiolog|logoped|osteopat|healthcare)/.test(
    text,
  );
}

export function validActivity(value: string) {
  const text = value.trim();
  return (
    text.length >= 2 &&
    text.length <= 90 &&
    /\p{L}/u.test(text) &&
    !/^(otro|other|altres)$/i.test(text) &&
    nonMedical(text)
  );
}

export function allowedBusiness(b: {
  sector: string;
  name: string;
  slug: string;
}) {
  return validActivity(b.sector) && nonMedical(b.name + " " + b.slug);
}

// Keep the owner's explanation aligned with the public booking checks.
export function bookingPauseReason(
  b: { name: string; slug: string; sector: string; terms: string },
  accepted: boolean,
) {
  if (!nonMedical(b.slug)) return "slug";
  if (!allowedBusiness(b)) return "profile";
  if (!nonMedical(b.terms)) return "terms";
  return accepted ? null : "agreement";
}
