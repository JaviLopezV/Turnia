import type { MetadataRoute } from "next";
import { homepages } from "./lib/public-site";

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.values(homepages).map(url => ({
    url,
    alternates: { languages: homepages },
  }));
}
