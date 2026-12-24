"use client";

import { agendaText } from "@/app/lib/agenda-language";
import CancelBookingDialog from "../../../components/CancelBookingDialog";
import { cancellationError } from "@/app/lib/booking-rules";
import { useNowTickEveryMinute } from "../../classes/hooks/useNowTickEveryMinute";
import { Tabs, Tab } from "@mui/material";
import { Alert, Button, Stack, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import { Box, CircularProgress, Divider, Paper } from "@mui/material";
import { useLocale, useTranslations } from "next-intl";

type BookingDto = {
  status: "ACTIVE" | "CANCELED";
  cancellationBlockedReason: string | null;
  id: string;
  createdAt: string;
  session: {
    id: string;
    title: string;
    type: string;
    instructor: string | null;
    startsAt: string;
    endsAt: string;
  };
};

export default function BookingsClient() {
  const t = useTranslations("fo.bookings");
  const locale = useLocale();
  const formatter = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const tabs = ["upcoming", "past", "canceled"] as const;
  const now = useNowTickEveryMinute(1000);
  const [cancelId, setCancelId] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState("upcoming");
  const [isAdmin, setIsAdmin] = React.useState(false);
  const operationInProgress = React.useRef(false);

  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [items, setItems] = React.useState<BookingDto[]>([]);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function load() {
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/my/bookings", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "LOAD_FAILED");
      setItems(data.bookings || []);
      setIsAdmin(data.isAdmin);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "LOAD_FAILED");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    load();
  }, []);

  async function cancel(bookingId: string) {
    if (operationInProgress.current) return;
    operationInProgress.current = true;
    setBusyId(bookingId);
    setErr(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "CANCEL_FAILED");
      await load();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "CANCEL_FAILED");
    } finally {
      operationInProgress.current = false;
      setBusyId(null);
    }
  }

  const cancelSession = items.find((item) => item.id === cancelId)?.session;

  const visible = items
    .filter((b) =>
      tab === "canceled"
        ? b.status === "CANCELED"
        : b.status === "ACTIVE" &&
          (tab === "upcoming"
            ? new Date(b.session.startsAt) > now
            : new Date(b.session.startsAt) <= now),
    )
    .sort((a, b) =>
      tab === "upcoming"
        ? Date.parse(a.session.startsAt) - Date.parse(b.session.startsAt)
        : Date.parse(b.session.startsAt) - Date.parse(a.session.startsAt),
    );

  return (
    <Paper variant="outlined">
      {err && (
        <Box p={2}>
          <Alert severity="error">
            {t.has(`errors.${err}`)
              ? t(`errors.${err}`)
              : t("errors.CANCEL_FAILED")}
          </Alert>
          <Button onClick={load}>{t("retry")}</Button>
        </Box>
      )}
      <Tabs
        aria-label={t("title")}
        value={tab}
        onChange={(_, value) => setTab(value)}
        variant="fullWidth"
      >
        {tabs.map((value) => (
          <Tab
            key={value}
            id={`class-bookings-tab-${value}`}
            aria-controls={`class-bookings-${value}`}
            value={value}
            label={t(value)}
          />
        ))}
      </Tabs>
      {tabs.map((value) => (
        <Box
          key={value}
          role="tabpanel"
          id={`class-bookings-${value}`}
          aria-labelledby={`class-bookings-tab-${value}`}
          hidden={tab !== value}
          tabIndex={0}
          aria-busy={tab === value && loading}
        >
          {tab === value &&
            (loading ? (
              <Stack alignItems="center" py={6}>
                <CircularProgress
                  aria-label={agendaText(locale)("Cargando…")}
                />
              </Stack>
            ) : !visible.length ? (
              !err && (
                <Box p={3}>
                  <Typography color="text.secondary">
                    {t("emptySection")}
                  </Typography>
                </Box>
              )
            ) : (
              <Stack>
                {visible.map((b) => {
                  const s = b.session;
                  const start = new Date(s.startsAt);
                  const end = new Date(s.endsAt);
                  const isBusy = busyId !== null;
                  const blockedReason = cancellationError(start, now, isAdmin);

                  return (
                    <Box key={b.id} px={3} py={2}>
                      <Typography fontWeight={900}>
                        {s.title}{" "}
                        <Typography component="span" color="text.secondary">
                          · {t(`types.${s.type}`)}
                        </Typography>
                      </Typography>

                      <Typography variant="body2" color="text.secondary">
                        <time dateTime={s.startsAt}>
                          {formatter.formatRange(start, end)}
                        </time>
                        {s.instructor
                          ? ` · ${t("instructor")}: ${s.instructor}`
                          : ""}
                      </Typography>

                      {tab === "upcoming" && (
                        <Box sx={{ mt: 1 }}>
                          {blockedReason && (
                            <Typography variant="body2" color="text.secondary">
                              {t(`errors.${blockedReason}`)}
                            </Typography>
                          )}
                          <Button
                            variant="outlined"
                            color="error"
                            disabled={isBusy || !!blockedReason}
                            onClick={() => setCancelId(b.id)}
                            fullWidth
                            endIcon={
                              isBusy ? (
                                <CircularProgress size={18} color="inherit" />
                              ) : undefined
                            }
                          >
                            {t("cancel")}
                          </Button>
                        </Box>
                      )}

                      <Divider sx={{ mt: 2 }} />
                    </Box>
                  );
                })}
              </Stack>
            ))}
        </Box>
      ))}
      <CancelBookingDialog
        open={cancelId !== null}
        detail={
          cancelSession
            ? `${cancelSession.title} · ${formatter.format(new Date(cancelSession.startsAt))}`
            : ""
        }
        onClose={() => setCancelId(null)}
        onConfirm={() => {
          if (cancelId) void cancel(cancelId);
          setCancelId(null);
        }}
      />
    </Paper>
  );
}
