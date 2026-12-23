import { getServerSession } from "next-auth";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import { authOptions } from "@/app/lib/auth";
import { businessFilters, businessOverview } from "@/app/lib/business-overview";
import { Link } from "@/i18n/navigation";
import BoCard from "../components/BoCard";
import BoPage from "../components/BoPage";

export default async function PlatformDashboard({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string | string[]; status?: string; page?: string }>;
}) {
  const { locale } = await params;
  const session = await getServerSession(authOptions);
  if (!session) redirect(`/${locale}/login`);
  const viewer = session.user as { id?: string; role?: string } | undefined;
  if (viewer?.role === "ADMIN") redirect(`/${locale}/bo/classes`);
  if (viewer?.role !== "SUPERADMIN" || !viewer.id) redirect(`/${locale}/login`);

  const { q, status, page } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 254) : "";
  const filter = businessFilters.find(value => value === status) ?? "all";
  const requestedPage = Number(page);
  const data = await businessOverview(viewer.id, {
    query,
    filter,
    page: Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
  });
  if (!data) redirect(`/${locale}/login`);

  const t = await getTranslations("platformAdmin");
  const count = new Intl.NumberFormat(locale);
  const metrics = [
    ["registered", data.registered],
    ["withServices", data.withServices],
    ["withSlots", data.withSlots],
    ["withReservations", data.withReservations],
    ["upcoming", data.upcomingBusinesses],
  ] as const;

  function pageLink(page: number) {
    const params = new URLSearchParams({ page: String(page) });
    if (query) params.set("q", query);
    if (filter !== "all") params.set("status", filter);
    return "/bo?" + params;
  }

  return (
    <BoPage title={t("title")}>
      <section aria-labelledby="activation-heading">
        <Typography id="activation-heading" component="h2" variant="h6" sx={{ mb: 1.5 }}>
          {t("activation")}
        </Typography>
        <Box component="dl" sx={{
          m: 0, display: "grid", gap: 1.5,
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(5, minmax(0, 1fr))" },
        }}>
          {metrics.map(([label, total]) => (
            <BoCard key={label} component="div" p={2}>
              <Typography component="dt" variant="body2" color="text.secondary">
                {t(label)}
              </Typography>
              <Typography component="dd" variant="h5" fontWeight={800} sx={{ m: 0, mt: 0.5 }}>
                {count.format(total)}
              </Typography>
            </BoCard>
          ))}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          {t("metricsNote")}
        </Typography>
        <Box sx={{ mt: 1.5 }}>
          <Link href="/bo?status=pending">{t("reviewQueue", { count: data.pendingBusinesses })}</Link>
        </Box>
      </section>

      <BoCard component="section" aria-labelledby="business-list-heading">
        <Typography id="business-list-heading" component="h2" variant="h6">{t("directory")}</Typography>
        <Box key={query + "/" + filter} component="form" action={`/${locale}/bo`} method="get" sx={{
          my: 2, display: "flex", flexWrap: "wrap", alignItems: "end", gap: 1.5,
          "& label": { display: "grid", gap: 0.5, flex: "1 1 11rem" },
          "& input, & select": {
            width: "100%", minHeight: 42, borderRadius: 1, px: 1,
            border: "1px solid", borderColor: "divider", bgcolor: "background.paper",
            color: "text.primary", font: "inherit",
          },
        }}>
          <label>
            {t("search")}
            <input name="q" type="search" defaultValue={query} maxLength={254} />
          </label>
          <label>
            {t("status")}
            <select name="status" defaultValue={filter}>
              {businessFilters.map(value => (
                <option key={value} value={value}>{t(`filters.${value}`)}</option>
              ))}
            </select>
          </label>
          <Button type="submit" variant="contained">{t("apply")}</Button>
          {(query || filter !== "all") && <Link href="/bo">{t("clear")}</Link>}
        </Box>

        <Typography variant="body2" color="text.secondary">{t("results", { count: data.matching })}</Typography>
        {data.businesses.length === 0 && <Typography sx={{ py: 2 }}>{t("empty")}</Typography>}
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: "none" }}>
          {data.businesses.map(business => (
            <Box component="li" key={business.id} sx={{ py: 2, borderBottom: "1px solid", borderColor: "divider" }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "start", sm: "center" }} justifyContent="space-between">
                <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                  <Typography component="h3" fontWeight={700}>
                    <Link href={`/bo/negocios/${encodeURIComponent(business.slug)}`}>
                      {business.name}
                    </Link>
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {business.sector} · {business.slug}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {t("services", { count: business.services })} · {t("slots", { count: business.upcomingSlots })}
                  </Typography>
                </Box>
                <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75 }} alignItems="center">
                  {business.pendingReview && <Chip size="small" color="warning" label={t("filters.pending")} />}
                  <Link href={`/reservar/${encodeURIComponent(business.slug)}`}>
                    {t("agenda")}
                  </Link>
                </Stack>
              </Stack>
            </Box>
          ))}
        </Box>
        {data.lastPage > 1 && (
          <Stack component="nav" aria-label={t("pagination")} direction="row" gap={1} alignItems="center" sx={{ mt: 2, flexWrap: "wrap" }}>
            {data.currentPage > 1 && <Link href={pageLink(data.currentPage - 1)}>{t("previous")}</Link>}
            <Typography variant="body2">{t("page", { current: data.currentPage, total: data.lastPage })}</Typography>
            {data.currentPage < data.lastPage && <Link href={pageLink(data.currentPage + 1)}>{t("next")}</Link>}
          </Stack>
        )}
      </BoCard>
    </BoPage>
  );
}
