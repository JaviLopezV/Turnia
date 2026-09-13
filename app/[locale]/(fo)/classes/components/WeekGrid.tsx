"use client";

import * as React from "react";
import { Box, Button, Typography } from "@mui/material";
import { useLocale } from "next-intl";
import type { ClassSessionDto } from "../types/classes";
import { dateKeyLocal } from "../utils/date";
import { DayColumn } from "./DayColumn";
import { WeekCalendarGrid } from "./WeekCalendarGrid/WeekCalendarGrid";

type Props = {
  weekDays: Date[];
  byDay: Record<string, ClassSessionDto[]>;
  busyId: string | null;
  onBook: (sessionId: string) => void;
  onCancel: (bookingId: string) => void;
  t: (key: string) => string;
};

export function WeekGrid({
  weekDays,
  byDay,
  busyId,
  onBook,
  onCancel,
  t,
}: Props) {
  const locale = useLocale();
  const [selectedDay, setSelectedDay] = React.useState<string | null>(null);
  const today = dateKeyLocal(new Date());
  const activeDay =
    weekDays.find((day) => dateKeyLocal(day) === selectedDay) ??
    weekDays.find((day) => dateKeyLocal(day) === today) ??
    weekDays[0];
  return (
    <>
      {/* Mobile: keep the current list-style columns */}
      <Box
        sx={{
          display: { xs: "grid", lg: "none" },
          gap: 2,
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            sm: "minmax(0, 1fr)",
          },
        }}
      >
        <Typography color="text.secondary">{t("chooseDay")}</Typography>
        <Box
          role="group"
          aria-label={t("chooseDay")}
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: 1,
          }}
        >
          {weekDays.map((day) => {
            const key = dateKeyLocal(day);
            const selected = key === dateKeyLocal(activeDay);
            return (
              <Button
                key={key}
                variant={selected ? "contained" : "outlined"}
                aria-pressed={selected}
                disabled={busyId !== null}
                aria-label={new Intl.DateTimeFormat(locale, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                }).format(day)}
                onClick={() => setSelectedDay(key)}
                sx={{
                  minWidth: 0,
                  flexDirection: "column",
                  px: 0.5,
                  py: 1,
                  textTransform: "none",
                }}
              >
                <Box component="span">
                  {new Intl.DateTimeFormat(locale, { weekday: "short" }).format(
                    day,
                  )}
                </Box>
                <Box
                  component="span"
                  sx={{ fontSize: "1.25rem", fontWeight: 800 }}
                >
                  {day.getDate()}
                </Box>
              </Button>
            );
          })}
        </Box>
        <Box aria-live="polite">
          <DayColumn
            day={activeDay}
            sessions={byDay[dateKeyLocal(activeDay)] || []}
            busyId={busyId}
            onBook={onBook}
            onCancel={onCancel}
            t={t}
          />
        </Box>
      </Box>

      {/* Desktop: calendar-like grid with hours column */}
      <Box sx={{ display: { xs: "none", lg: "block" } }}>
        <WeekCalendarGrid
          weekDays={weekDays}
          byDay={byDay}
          busyId={busyId}
          onBook={onBook}
          onCancel={onCancel}
          t={t}
        />
      </Box>
    </>
  );
}
