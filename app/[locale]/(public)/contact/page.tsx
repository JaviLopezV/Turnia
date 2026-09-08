"use client";
import { useTranslations } from "next-intl";
import PageIntro from "../../components/public/PageIntro";
import { Button, Container } from "@mui/material";

export default function Page() {
  const t = useTranslations("publicSite.contact");
  return (
    <>
      <PageIntro eyebrow={t("eyebrow")} title={t("title")} body={t("body")} />
      <Container maxWidth="lg" sx={{ pb: 8 }}>
        <Button
          component="a"
          href="mailto:arrow.apps.jlv@gmail.com"
          variant="contained"
        >
          arrow.apps.jlv@gmail.com
        </Button>
      </Container>
    </>
  );
}
