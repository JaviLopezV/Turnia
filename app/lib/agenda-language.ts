import copy from "./agenda-copy.json";

const translations: Record<string, string[]> = copy;

export function agendaText(locale: string) {
  const index = locale === "en" ? 0 : locale === "ca" ? 1 : -1;
  return (text: string) =>
    index >= 0 && Object.hasOwn(translations, text)
      ? (translations[text][index] ?? text)
      : text;
}

export function partyLabel(size: number, locale: string) {
  return size + " " + agendaText(locale)(size === 1 ? "comensal" : "comensales");
}
