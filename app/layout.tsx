import { getLocale } from "next-intl/server";
import SiteLoader from "./site-loader";
import "./palette.css";
import "./site-loader.css";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang={await getLocale()} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const mode=localStorage.getItem('turnia-theme');if(mode==='dark'||mode==='light')document.documentElement.dataset.theme=mode}catch{}`,
          }}
        />
      </head>
      <body>
        <SiteLoader />
        {children}
      </body>
    </html>
  );
}
