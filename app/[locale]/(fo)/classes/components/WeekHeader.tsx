"use client";

import { Button, Stack, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import { useLocale } from "next-intl";
import { Box, Paper } from "@mui/material";
import { fmtWeekRange } from "../utils/date";

type Props = {
  title: string;
  weekStart: Date;
  weekEnd: Date;
  navigationDisabled: boolean;
  weekOffset: number;
  onPrev: () => void;
  onThisWeek: () => void;
  onNext: () => void;
  tPrev: string;
  tThis: string;
  tNext: string;
};

export function WeekHeader(props: Props) {
  const {
    title,
    weekStart,
    weekEnd,
    navigationDisabled,
    weekOffset,
    onPrev,
    onThisWeek,
    onNext,
    tPrev,
    tThis,
    tNext,
  } = props;

  const locale = useLocale();

  return (
    <Paper variant="outlined">
      <Box
        px={{ xs: 2, sm: 3 }}
        py={2}
        sx={{
          display: "flex",
          gap: 2,
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
        }}
      >
        <Box>
          <Typography component="h1" variant="h5" fontWeight={900}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" aria-live="polite">
            {fmtWeekRange(weekStart, weekEnd, locale)}
          </Typography>
        </Box>

        <Stack
          direction="row"
          gap={1}
          alignItems="center"
          sx={{
            display: { xs: "grid", sm: "flex" },
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            width: { xs: "100%", sm: "auto" },
          }}
        >
          <Button
            variant="outlined"
            onClick={onPrev}
            disabled={navigationDisabled}
          >
            {tPrev}
          </Button>
          <Button
            variant="outlined"
            onClick={onNext}
            disabled={navigationDisabled}
          >
            {tNext}
          </Button>
          <Button
            variant="text"
            onClick={onThisWeek}
            disabled={navigationDisabled || weekOffset === 0}
            sx={{ gridColumn: "1 / -1" }}
          >
            {tThis}
          </Button>
        </Stack>
      </Box>
    </Paper>
  );
}
