import { requireBoUser } from "@/app/lib/backoffice-auth";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import { platformBusinessDetail } from "@/app/lib/business-overview";
import { Link } from "@/i18n/navigation";
import BoCard from "../../../components/BoCard";
import BoPage from "../../../components/BoPage";
import { moderateBusiness } from "./actions";

export default async function BusinessDetail({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ moderation?: string }>;
}) {
  const { locale, slug } = await params;
  const { userId, role } = await requireBoUser(locale);
  if (role !== "SUPERADMIN") redirect(`/${locale}/bo`);

  const result = await platformBusinessDetail(userId, slug);
  if (result.status === "forbidden") redirect(`/${locale}/login`);
  if (result.status === "missing") notFound();

  const { business } = result;
  const { moderation } = await searchParams;
  const suspended = Boolean(business.suspendedAt);
  const t = await getTranslations("platformAdmin");
  const number = new Intl.NumberFormat(locale);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid",
  });
  const calendarStatus = suspended ? t("moderation.status")
    : !business.eligible ? t("ineligible")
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
      {business.name && (
        <BoCard component="section" aria-labelledby="moderation-heading">
          <Typography id="moderation-heading" component="h2" variant="h6">
            {t("moderation.title")}
          </Typography>
          {business.suspendedAt && (
            <Typography sx={{ mt: 1 }}>
              {t("moderation.since", { date: date.format(business.suspendedAt) })}
            </Typography>
          )}
          {moderation === "suspended" || moderation === "reactivated" || moderation === "stale" ? (
            <Alert severity={moderation === "stale" ? "warning" : "success"} sx={{ mt: 2 }}>
              {t(`moderation.${moderation}`)}
            </Alert>
          ) : null}
          <Box component="details" key={String(suspended)} sx={{ mt: 2, "& summary": { cursor: "pointer", width: "fit-content" } }}>
            <Typography component="summary" fontWeight={600}>
              {t(suspended ? "moderation.reactivate" : "moderation.suspend")}
            </Typography>
            <Stack
              component="form"
              action={moderateBusiness.bind(null, slug, business.suspendedAt?.toISOString() ?? null)}
              spacing={1.5}
              sx={{ mt: 1.5, alignItems: "flex-start" }}
            >
              <Typography>{t(suspended ? "moderation.reactivateHelp" : "moderation.suspendHelp")}</Typography>
              <Button type="submit" variant="contained" color={suspended ? "primary" : "error"}>
                {t(suspended ? "moderation.confirmReactivate" : "moderation.confirmSuspend")}
              </Button>
            </Stack>
          </Box>
        </BoCard>
      )}
    </BoPage>
  );
}
