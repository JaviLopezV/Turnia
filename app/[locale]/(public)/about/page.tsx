"use client";
import { useTranslations } from "next-intl";
import PageIntro from "../../components/public/PageIntro";

export default function Page() {
  const t = useTranslations("publicSite.about");
  return (
    <>
      <PageIntro eyebrow={t("eyebrow")} title={t("title")} body={t("body")} />
    </>
  );
}
