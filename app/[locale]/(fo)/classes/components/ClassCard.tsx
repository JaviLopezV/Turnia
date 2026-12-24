"use client";

import { useLocale } from "next-intl";

import { Button, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import { Box, Chip, CircularProgress } from "@mui/material";
import type { ClassSessionDto } from "../types/classes";
import { fmtTime } from "../utils/date";

type Props = {
  s: ClassSessionDto;
  busyId: string | null;
  onBook: (sessionId: string) => void;
  onCancel: (bookingId: string) => void;
  t: (key: string) => string;
};

export function ClassCard({ s, busyId, onBook, onCancel, t }: Props) {
  const locale = useLocale();
  const start = new Date(s.startsAt);
  const end = new Date(s.endsAt);

  const isBusy = busyId !== null;

  return (
    <Box px={2} py={2.5}>
      {s.myBookingId && (
        <Chip
          color="success"
          variant="outlined"
          label={t("reserved")}
          sx={{ mb: 1, fontSize: "1rem", height: "auto", py: 0.5 }}
        />
      )}
      <Typography fontWeight={800}>
        {fmtTime(start, locale)}–{fmtTime(end, locale)}
      </Typography>

      <Typography fontWeight={800} sx={{ mt: 0.25 }}>
        {s.title}{" "}
        <Typography component="span" color="text.secondary" fontWeight={600}>
          · {t(`types.${s.type}`)}
        </Typography>
      </Typography>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
        {`${s.remaining} ${t("spots")} ${s.capacity}`}
        {s.instructor ? ` · ${t("instructor")}: ${s.instructor}` : ""}
      </Typography>

      {s.notes ? (
        <Typography variant="body2" sx={{ mt: 0.5 }}>
          {s.notes}
        </Typography>
      ) : null}

      {(s.myBookingId
        ? s.cancellationBlockedReason
        : s.bookingBlockedReason) && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ display: "block", mt: 1 }}
        >
          {t(
            `errors.${s.myBookingId ? s.cancellationBlockedReason : s.bookingBlockedReason}`,
          )}
        </Typography>
      )}
      <Box sx={{ mt: 1 }}>
        {s.myBookingId ? (
          <Button
            variant="outlined"
            color="error"
            size="large"
            fullWidth
            disabled={isBusy || !!s.cancellationBlockedReason}
            onClick={() => onCancel(s.myBookingId!)}
            endIcon={
              busyId === s.id || busyId === s.myBookingId ? (
                <CircularProgress size={16} color="inherit" />
              ) : undefined
            }
          >
            {t("cancel")}
          </Button>
        ) : (
          <Button
            variant="contained"
            size="large"
            fullWidth
            disabled={isBusy || !!s.bookingBlockedReason}
            onClick={() => onBook(s.id)}
            endIcon={
              busyId === s.id || busyId === s.myBookingId ? (
                <CircularProgress size={16} color="inherit" />
              ) : undefined
            }
          >
            {s.isFull ? t("full") : t("book")}
          </Button>
        )}
      </Box>
    </Box>
  );
}
