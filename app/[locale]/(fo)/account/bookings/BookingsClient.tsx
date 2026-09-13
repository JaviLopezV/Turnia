"use client";

import CancelBookingDialog from "../../../components/CancelBookingDialog";
import { cancellationError } from "@/app/lib/booking-rules";
import { useNowTickEveryMinute } from "../../classes/hooks/useNowTickEveryMinute";
import { Tabs, Tab } from "@mui/material";
import { Alert, Button, Stack, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import { Box, CircularProgress, Divider, Paper } from "@mui/material";
import { useTranslations } from "next-intl";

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

function fmt(d: Date) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function BookingsClient() {
  const t = useTranslations("fo.bookings");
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
    } catch (e: any) {
      setErr(e?.message || "LOAD_FAILED");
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
    } catch (e: any) {
      setErr(e?.message || "CANCEL_FAILED");
    } finally {
      operationInProgress.current = false;
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <Stack alignItems="center" py={6}>
        <CircularProgress />
      </Stack>
    );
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
        value={tab}
        onChange={(_, value) => setTab(value)}
        variant="fullWidth"
      >
        <Tab value="upcoming" label={t("upcoming")} />
        <Tab value="past" label={t("past")} />
        <Tab value="canceled" label={t("canceled")} />
      </Tabs>
      {!visible.length && (
        <Box p={3}>
          <Typography color="text.secondary">{t("emptySection")}</Typography>
        </Box>
      )}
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
                {fmt(start)} – {fmt(end)}
                {s.instructor ? ` · ${t("instructor")}: ${s.instructor}` : ""}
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
      <CancelBookingDialog
        open={cancelId !== null}
        detail={
          cancelSession
            ? `${cancelSession.title} · ${fmt(new Date(cancelSession.startsAt))}`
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
