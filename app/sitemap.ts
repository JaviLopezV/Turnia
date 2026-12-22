import { sectors } from "./lib/sector-pages";
import type { MetadataRoute } from "next";
import { pageUrls } from "./lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "",
    "/ayuda",
    "/calculadora",
    ...sectors.map((s) => "/" + s.slug),
  ].flatMap((path) => {
    const languages = pageUrls(path);
    return Object.values(languages).map((url) => ({
      url,
      alternates: { languages },
    }));
  });
}
