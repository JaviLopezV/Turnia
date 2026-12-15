import { platform } from "@/app/lib/platform";
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: platform.name,
    short_name: platform.name,
    description: "Gestión de citas, clases y reservas",
    start_url: "/es",
    display: "standalone",
    background_color: "#121735",
    theme_color: "#121735",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
