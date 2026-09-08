"use client";
import { useTranslations } from "next-intl";
import PageIntro from "../../components/public/PageIntro";
import { Container } from "@mui/material";
import ServicesGrid from "../../components/public/ServicesGrid";
export default function Page() {
  const t = useTranslations("publicSite.services");
  return (
    <>
      <PageIntro eyebrow={t("eyebrow")} title={t("title")} body={t("body")} />
      <Container maxWidth="lg" sx={{ pb: 8 }}>
        <ServicesGrid />
      </Container>
    </>
  );
}
