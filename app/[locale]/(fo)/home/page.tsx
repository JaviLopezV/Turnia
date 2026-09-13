import PublicHome from "../../components/public/PublicHome";
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { authOptions } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { enforceFoPageStatus } from "@/app/lib/pages";

type Props = {
  params: Promise<{ locale: string }>;
};

function formatDateTime(locale: string, date: Date) {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function initials(name?: string | null) {
  const safe = (name ?? "").trim();
  if (!safe) return "?";
  const parts = safe.split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase()).join("");
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations("fo.home");

  const session = await getServerSession(authOptions);
  if (!session) return <PublicHome />;
  await enforceFoPageStatus({ locale, path: "/home" });

  const userId = (session.user as { id?: string } | undefined)?.id;
  if (!userId) redirect(`/${locale}/auth`);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      availableClasses: true,
      availablePrivateClasses: true,
      disabled: true,
      deleted: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user || user.deleted) redirect(`/${locale}/auth`);

  const now = new Date();

  const [upcoming, totalUpcoming, totalPast, totalCanceled] = await Promise.all(
    [
      prisma.booking.findMany({
        where: {
          userId,
          status: "ACTIVE",
          session: { startsAt: { gt: now } },
        },
        include: {
          session: {
            select: {
              id: true,
              title: true,
              type: true,
              instructor: true,
              startsAt: true,
              endsAt: true,
            },
          },
        },
        orderBy: { session: { startsAt: "asc" } },
        take: 3,
      }),
      prisma.booking.count({
        where: { userId, status: "ACTIVE", session: { startsAt: { gt: now } } },
      }),
      prisma.booking.count({
        where: {
          userId,
          status: "ACTIVE",
          session: { startsAt: { lte: now } },
        },
      }),
      prisma.booking.count({
        where: { userId, status: "CANCELED" },
      }),
    ],
  );

  const next = upcoming[0]?.session;

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        alignItems={{ xs: "flex-start", sm: "center" }}
        justifyContent="space-between"
      >
        <Stack spacing={0.75}>
          <Typography variant="h4" fontWeight={800}>
            {t("title")}
          </Typography>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
          >
            <Chip
              sx={{ display: { xs: "none", md: "inline-flex" } }}
              size="small"
              label={t("chips.role", { role: user.role })}
            />
            {user.disabled ? (
              <Chip size="small" color="warning" label={t("chips.disabled")} />
            ) : (
              <Chip size="small" color="success" label={t("chips.active")} />
            )}
            <Chip
              size="small"
              variant="outlined"
              label={t("chips.credits", { count: user.availableClasses })}
            />
            <Chip
              size="small"
              variant="outlined"
              label={t("chips.privateCredits", {
                count: user.availablePrivateClasses,
              })}
            />
          </Stack>
        </Stack>
      </Stack>

      <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
        <Typography color="text.secondary">{t("mobileIntro")}</Typography>
        <Link href="/classes" style={{ textDecoration: "none" }}>
          <Button component="span" variant="contained" size="large" fullWidth>
            {t("quick.cards.classes.cta")}
          </Button>
        </Link>
        <Link href="/account/bookings" style={{ textDecoration: "none" }}>
          <Button component="span" variant="outlined" size="large" fullWidth>
            {t("quick.cards.bookings.cta")}
          </Button>
        </Link>
      </Stack>
      {/* Main layout (no Grid) */}
      <Stack spacing={2}>
        {/* Top row: Profile + Upcoming */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          alignItems="stretch"
        >
          {/* Profile (md ~ 5/12) */}
          <Box
            sx={{
              flex: { md: 5 },
              minWidth: 0,
              display: { xs: "none", md: "block" },
            }}
          >
            <Card variant="outlined">
              <CardContent>
                <Stack spacing={1.5}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar sx={{ width: 48, height: 48 }}>
                      {initials(user.name)}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="h6" fontWeight={800} noWrap>
                        {user.name || t("profile.noName")}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" noWrap>
                        {user.email}
                      </Typography>
                    </Box>
                  </Stack>

                  <Divider />

                  <Stack spacing={0.75}>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      spacing={2}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {t("profile.memberSince")}
                      </Typography>
                      <Typography variant="body2" fontWeight={700}>
                        {new Intl.DateTimeFormat(locale, {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }).format(user.createdAt)}
                      </Typography>
                    </Stack>

                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      spacing={2}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {t("profile.lastUpdate")}
                      </Typography>
                      <Typography variant="body2" fontWeight={700}>
                        {new Intl.DateTimeFormat(locale, {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }).format(user.updatedAt)}
                      </Typography>
                    </Stack>

                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      spacing={2}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {t("profile.totalBookings")}
                      </Typography>
                      <Typography variant="body2" fontWeight={700}>
                        {t("profile.totalBookingsValue", {
                          upcoming: totalUpcoming,
                          past: totalPast,
                          canceled: totalCanceled,
                        })}
                      </Typography>
                    </Stack>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Box>

          {/* Upcoming (md ~ 7/12) */}
          <Box sx={{ flex: { md: 7 }, minWidth: 0 }}>
            <Card variant="outlined">
              <CardContent>
                <Stack spacing={1.5}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography variant="h6" fontWeight={800}>
                      {t("upcoming.title")}
                    </Typography>

                    <Link
                      href="/account/bookings"
                      style={{ textDecoration: "none" }}
                    >
                      <Button size="small" component="span">
                        {t("upcoming.viewAll")}
                      </Button>
                    </Link>
                  </Stack>

                  {next ? (
                    <Box>
                      <Typography variant="body1" fontWeight={800}>
                        {next.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {t("upcoming.nextLine", {
                          when: formatDateTime(locale, next.startsAt),
                          type: next.type,
                        })}
                      </Typography>
                      {next.instructor ? (
                        <Typography variant="body2" color="text.secondary">
                          {t("upcoming.instructor", { name: next.instructor })}
                        </Typography>
                      ) : null}
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      {t("upcoming.empty")}
                    </Typography>
                  )}

                  {upcoming.length > 1 && (
                    <Stack spacing={1}>
                      <Divider />
                      <Typography variant="subtitle2" color="text.secondary">
                        {t("upcoming.listTitle", {
                          count: upcoming.length - 1,
                        })}
                      </Typography>

                      <Stack spacing={1}>
                        {upcoming.slice(1).map(
                          (b: {
                            id: string;
                            session: {
                              id: string;
                              title: string;
                              type: string | null;
                              startsAt: Date;
                              instructor: string | null;
                            };
                          }) => (
                            <Box
                              key={b.id}
                              sx={{
                                border: 1,
                                borderColor: "divider",
                                borderRadius: 2,
                                p: 1.25,
                              }}
                            >
                              <Stack
                                direction={{ xs: "column", sm: "row" }}
                                spacing={0.75}
                                justifyContent="space-between"
                                alignItems={{ xs: "flex-start", sm: "center" }}
                              >
                                <Box sx={{ minWidth: 0 }}>
                                  <Typography variant="body2" fontWeight={800}>
                                    {b.session.title}
                                  </Typography>
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    {formatDateTime(locale, b.session.startsAt)}
                                    {b.session.type
                                      ? ` · ${b.session.type}`
                                      : ""}
                                  </Typography>
                                </Box>
                                <Chip
                                  size="small"
                                  variant="outlined"
                                  label={t("upcoming.bookingActive")}
                                />
                              </Stack>
                            </Box>
                          ),
                        )}
                      </Stack>
                    </Stack>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Box>
        </Stack>

        {/* Quick actions (no Grid) */}
        <Box sx={{ minWidth: 0, display: { xs: "none", md: "block" } }}>
          <Card variant="outlined">
            <CardContent>
              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
                alignItems="stretch"
              >
                {/* Left intro (md ~ 4/12) */}
                <Box sx={{ flex: { md: 4 }, minWidth: 0 }}>
                  <Stack spacing={0.5}>
                    <Typography variant="subtitle2" color="text.secondary">
                      {t("quick.title")}
                    </Typography>
                    <Typography variant="h6" fontWeight={800}>
                      {t("quick.subtitle")}
                    </Typography>
                  </Stack>
                </Box>

                {/* Right cards (md ~ 8/12) */}
                <Box sx={{ flex: { md: 8 }, minWidth: 0 }}>
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1.5}
                    alignItems="stretch"
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Card variant="outlined" sx={{ height: "100%" }}>
                        <CardContent>
                          <Stack spacing={0.75}>
                            <Typography variant="subtitle1" fontWeight={800}>
                              {t("quick.cards.classes.title")}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {t("quick.cards.classes.body")}
                            </Typography>
                            <Box>
                              <Link
                                href="/classes"
                                style={{ textDecoration: "none" }}
                              >
                                <Button size="small" component="span">
                                  {t("quick.cards.classes.cta")}
                                </Button>
                              </Link>
                            </Box>
                          </Stack>
                        </CardContent>
                      </Card>
                    </Box>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Card variant="outlined" sx={{ height: "100%" }}>
                        <CardContent>
                          <Stack spacing={0.75}>
                            <Typography variant="subtitle1" fontWeight={800}>
                              {t("quick.cards.bookings.title")}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {t("quick.cards.bookings.body")}
                            </Typography>
                            <Box>
                              <Link
                                href="/account/bookings"
                                style={{ textDecoration: "none" }}
                              >
                                <Button size="small" component="span">
                                  {t("quick.cards.bookings.cta")}
                                </Button>
                              </Link>
                            </Box>
                          </Stack>
                        </CardContent>
                      </Card>
                    </Box>
                  </Stack>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      </Stack>
    </Stack>
  );
}
