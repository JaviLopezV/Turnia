import SiteLoader from "./site-loader";
import "./site-loader.css";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        <SiteLoader />
        {children}
      </body>
    </html>
  );
}
