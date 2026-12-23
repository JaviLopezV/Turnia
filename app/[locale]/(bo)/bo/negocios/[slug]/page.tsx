import { getServerSession } from "next-auth";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { Box, Stack, Typography } from "@mui/material";
import { authOptions } from "@/app/lib/auth";
import { platformBusinessDetail } from "@/app/lib/business-overview";
import { Link } from "@/i18n/navigation";
import BoCard from "../../../components/BoCard";
import BoPage from "../../../components/BoPage";

export default async function BusinessDetail({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/${locale}/login`);
  const viewer = session.user as { id?: string; role?: string } | undefined;
  if (viewer?.role !== "SUPERADMIN" || !viewer.id) redirect(`/${locale}/bo`);

  const result = await platformBusinessDetail(viewer.id, slug);
  if (result.status === "forbidden") redirect(`/${locale}/login`);
  if (result.status === "missing") notFound();

  const { business } = result;
  const t = await getTranslations("platformAdmin");
  const number = new Intl.NumberFormat(locale);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid",
  });
  const calendarStatus = !business.eligible ? t("ineligible")
    : !business.acceptedAt ? t("needsAgreement")
    : !business.openSlots ? t("noOpenSlots")
    : t("configured");

  const fields = [
    [t("ownerEmail"), <a key="owner" href={`mailto:${business.email}`}>{business.email}</a>],
    [t("calendarStatus"), calendarStatus],
    [t("termsStatus"), business.acceptedAt ? date.format(business.acceptedAt) : t("needsAgreement")],
    [t("nextSlot"), business.nextSlot ? date.format(business.nextSlot) : t("noOpenSlots")],
    [t("servicesLabel"), number.format(business.services)],
    [t("upcoming"), number.format(business.openSlots)],
    [t("pendingLabel"), number.format(business.pending)],
    [t("acceptedLabel"), number.format(business.accepted)],
    [t("approval"), business.review ? t("manualApproval") : t("automaticApproval")],
    [t("reminders"), business.reminders ? t("enabled") : t("disabled")],
    [t("leadTime"), t("hours", { count: business.leadHours })],
  ];

  return (
    <BoPage title={business.name} subtitle={business.sector}>
      <Stack direction="row" gap={2} sx={{ flexWrap: "wrap" }}>
        <Link href="/bo">{t("directory")}</Link>
        <Link href={`/reservar/${encodeURIComponent(business.slug)}`}>{t("agenda")}</Link>
      </Stack>
      <BoCard component="section" aria-labelledby="business-status-heading">
        <Typography id="business-status-heading" component="h2" variant="h6">
          {t("operationalStatus")}
        </Typography>
        <Box component="dl" sx={{
          m: 0, mt: 2, display: "grid", gap: 2, overflowWrap: "anywhere",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" },
        }}>
          {fields.map(([label, value], index) => (
            <Box key={index} sx={{ borderBottom: "1px solid", borderColor: "divider", pb: 1 }}>
              <Typography component="dt" variant="body2" color="text.secondary">{label}</Typography>
              <Typography component="dd" sx={{ m: 0, fontWeight: 600 }}>{value}</Typography>
            </Box>
          ))}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          {t("detailNote")}
        </Typography>
      </BoCard>
    </BoPage>
  );
}
