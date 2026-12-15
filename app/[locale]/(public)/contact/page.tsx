"use client";
import { platform } from "@/app/lib/platform";
import { useLocale, useTranslations } from "next-intl";
import PageIntro from "../../components/public/PageIntro";
import { Button, Container } from "@mui/material";

export default function Page() {
  const locale = useLocale();
  const help = useTranslations("legalDocs");
  const t = useTranslations("publicSite.contact");
  return (
    <>
      <PageIntro eyebrow={t("eyebrow")} title={t("title")} body={t("body")} />
      <Container maxWidth="lg" sx={{ pb: 8 }}>
        <Button component="a" href={`/${locale}/ayuda`}>
          {help("help")}
        </Button>
        {platform.email !== "contacto@example.com" && (
          <Button
            component="a"
            href={`mailto:${platform.email}`}
            variant="contained"
          >
            {platform.email}
          </Button>
        )}
      </Container>
    </>
  );
}
