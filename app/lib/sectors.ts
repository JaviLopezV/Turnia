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
] as const;

export function nonMedical(value: string) {
  const text = value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  return !/(?:^|[^a-z])(?:clinic|dental|dentist|odont|ortodon|fisiot|fisio|physio|psic|psyc|medic|metg|sanitari|salut\b|salud\b|terap|therap|hospital|pediatr|diagnos|cirug|quirurg|farmac|podolog|pacient|patient|infermer|enfermer|rehabilit|nutricion|nutricio|dietist|optometr|oftalm|dermat|ginecol|cardiolog|logoped|osteopat|healthcare)/.test(
    text,
  );
}

export function allowedBusiness(b: {
  sector: string;
  name: string;
  slug: string;
}) {
  return (
    sectors.some((s) => s === b.sector) && nonMedical(b.name + " " + b.slug)
  );
}
