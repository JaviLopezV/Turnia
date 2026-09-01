import { Stack, Typography } from "@jlopvil/mui-kit";

import { getTranslations } from "next-intl/server";
import ClassesClient from "./ClassesClient";
import { enforceFoPageStatus } from "@/app/lib/pages";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function ClassesPage({ params }: Props) {
  const { locale } = await params;
  await enforceFoPageStatus({ locale, path: "/classes" });
  const t = await getTranslations("fo.classes");

  return (
    <Stack spacing={2.5}>
      <Stack spacing={0.5}>
        <Typography variant="h4" fontWeight={800}>
          {t("title")}
        </Typography>
        <Typography color="text.secondary">{t("subtitle")}</Typography>
      </Stack>

      <ClassesClient />
    </Stack>
  );
}
