import { cookies } from "next/headers";
import SiteLoader from "./site-loader";
import "./palette.css";
import "./site-loader.css";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dark = (await cookies()).get("panel-theme")?.value === "dark";
  return (
    <html lang="es" data-panel-theme={dark ? "dark" : "light"}>
      <body>
        <SiteLoader />
        {children}
      </body>
    </html>
  );
}
