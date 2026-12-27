import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin(); // usa i18n/request.ts por defecto

const nextConfig: NextConfig = {
  // Si estás en Next 15, esto evita problemas con Turbopack en algunos casos:
  turbopack: {},
  async redirects() {
    return [
      {
        source: "/:locale(es|en|ca)/:page(home|classes|under-construction)",
        destination: "/:locale",
        permanent: true,
      },
      {
        source: "/:locale(es|en|ca)/account/:page(bookings|settings)",
        destination: "/:locale/cliente",
        permanent: true,
      },
      {
        source: "/:locale(es|en|ca)/bo/pages",
        destination: "/:locale/bo",
        permanent: true,
      },
      {
        source: "/:locale(es|en|ca)/:page(services|about|contact)",
        destination: "/:locale",
        permanent: true,
      },
      {
        source: "/:page(services|about|contact|home|classes|under-construction)",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
