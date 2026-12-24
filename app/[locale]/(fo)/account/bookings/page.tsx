import { Stack, Typography } from "@mui/material";
import { getTranslations } from "next-intl/server";
import BookingsClient from "./BookingsClient";
import { enforceFoPageStatus } from "@/app/lib/pages";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function MyBookingsPage({ params }: Props) {
  const { locale } = await params;
  await enforceFoPageStatus({ locale, path: "/account/bookings" });
  const t = await getTranslations("fo.bookings");

  return (
    <Stack spacing={2.5}>
      <Typography component="h1" variant="h4" fontWeight={800}>
        {t("title")}
      </Typography>

      <BookingsClient />
    </Stack>
  );
}
