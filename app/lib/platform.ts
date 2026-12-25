export const platform = {
  name: process.env.NEXT_PUBLIC_PLATFORM_NAME || "BookMyHour",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contacto@example.com",
  owner: process.env.NEXT_PUBLIC_LEGAL_OWNER || "[Titular]",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://example.com",
};
export async function platformMessages(locale: string) {
  const source = (await import(`../../messages/${locale}.json`)).default;
  // Legal source strings retain their original wording for existing acceptances.
  return JSON.parse(JSON.stringify(source), (_, value) =>
    typeof value === "string"
      ? value
          .replace(/Turnia|BookMyHour/g, () => platform.name)
          .replaceAll("[Titular]", () => platform.owner)
          .replaceAll("contacto@example.com", () => platform.email)
          .replaceAll("https://example.com", () => platform.url)
      : value,
  );
}
