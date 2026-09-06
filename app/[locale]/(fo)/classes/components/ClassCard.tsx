"use client";

import { Button, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import { Box, CircularProgress } from "@mui/material";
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
  const start = new Date(s.startsAt);
  const end = new Date(s.endsAt);

  const isBusy = busyId !== null;

  return (
    <Box px={2} py={1.5}>
      <Typography fontWeight={800}>
        {fmtTime(start)}–{fmtTime(end)}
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
          variant="caption"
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
            size="small"
            disabled={isBusy || !!s.cancellationBlockedReason}
            onClick={() => onCancel(s.myBookingId!)}
            endIcon={
              isBusy ? (
                <CircularProgress size={16} color="inherit" />
              ) : undefined
            }
          >
            {t("cancel")}
          </Button>
        ) : (
          <Button
            variant="contained"
            size="small"
            disabled={isBusy || !!s.bookingBlockedReason}
            onClick={() => onBook(s.id)}
            endIcon={
              isBusy ? (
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
