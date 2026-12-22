const configuredName = process.env.NEXT_PUBLIC_PLATFORM_NAME;
export const brandName =
  !configuredName || configuredName === "Turnia" ? "BookMyHour" : configuredName;

export function brandedSender(from: string) {
  return from.replace(/^Turnia(?=\s*<)/, () => brandName);
}

export const platform = {
  name: brandName,
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contacto@example.com",
  owner: process.env.NEXT_PUBLIC_LEGAL_OWNER || "[Titular]",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://example.com",
};
export async function platformMessages(locale: string) {
  const source = (await import(`../../messages/${locale}.json`)).default;
  return JSON.parse(JSON.stringify(source), (_, value) =>
    typeof value === "string"
      ? value
          .replaceAll("BookMyHour", () => platform.name)
          .replaceAll("[Titular]", () => platform.owner)
          .replaceAll("contacto@example.com", () => platform.email)
          .replaceAll("https://example.com", () => platform.url)
      : value,
  );
}
