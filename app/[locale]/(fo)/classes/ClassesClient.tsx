"use client";

import { agendaText } from "@/app/lib/agenda-language";
import CancelBookingDialog from "../../components/CancelBookingDialog";
import { Link } from "@/i18n/navigation";
import { Alert, Button, Stack, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import { Box, CircularProgress, Paper } from "@mui/material";
import { useLocale, useTranslations } from "next-intl";
import { useWeekCalendar } from "./hooks/useWeekCalendar";
import { useClassesWeek } from "./hooks/useClassesWeek";
import { WeekHeader } from "./components/WeekHeader";
import { WeekGrid } from "./components/WeekGrid";

export default function ClassesClient() {
  const t = useTranslations("fo.classes");
  const locale = useLocale();
  const [cancelId, setCancelId] = React.useState<string | null>(null);

  const { weekOffset, setWeekOffset, weekStart, weekEnd, weekDays } =
    useWeekCalendar();
  const { loading, err, items, balances, busyId, byDay, reload, book, cancel } =
    useClassesWeek(weekStart);

  const translateError = React.useCallback(
    (code: string) => {
      const key = `errors.${code}`;
      return t.has(key) ? t(key) : t("errors.LOAD_FAILED");
    },
    [t],
  );

  const cancelSession = items.find((item) => item.myBookingId === cancelId);

  return (
    <Stack spacing={2}>
      <WeekHeader
        title={t("calendarTitle")}
        weekStart={weekStart}
        weekEnd={weekEnd}
        navigationDisabled={busyId !== null}
        weekOffset={weekOffset}
        onPrev={() => setWeekOffset((w) => w - 1)}
        onThisWeek={() => setWeekOffset(0)}
        onNext={() => setWeekOffset((w) => w + 1)}
        tPrev={t("prevWeek")}
        tThis={t("thisWeek")}
        tNext={t("nextWeek")}
      />

      {!loading && !balances && (
        <Button component={Link} href="/auth" variant="outlined">
          {t("signIn")}
        </Button>
      )}
      {balances && <Typography>{t("balances", balances)}</Typography>}

      {err ? (
        <Stack spacing={2}>
          <Alert severity="error">{translateError(err)}</Alert>
          <Button variant="contained" onClick={reload}>
            {t("retry")}
          </Button>
        </Stack>
      ) : null}

      {loading ? (
        <Stack alignItems="center" py={6}>
          <CircularProgress aria-label={agendaText(locale)("Cargando…")} />
        </Stack>
      ) : null}

      {!loading && !err && items.length === 0 ? (
        <Paper variant="outlined">
          <Box p={3}>
            <Typography color="text.secondary">{t("emptyWeek")}</Typography>
          </Box>
        </Paper>
      ) : null}

      <Box hidden={loading || items.length === 0}>
        <WeekGrid
          weekDays={weekDays}
          byDay={byDay}
          busyId={busyId}
          onBook={book}
          onCancel={setCancelId}
          t={t}
        />
      </Box>
      <CancelBookingDialog
        open={cancelId !== null}
        detail={
          cancelSession
            ? `${cancelSession.title} · ${new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(new Date(cancelSession.startsAt))}`
            : ""
        }
        onClose={() => setCancelId(null)}
        onConfirm={() => {
          if (cancelId) void cancel(cancelId);
          setCancelId(null);
        }}
      />
    </Stack>
  );
}
