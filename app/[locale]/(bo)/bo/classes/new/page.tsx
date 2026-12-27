"use client";

import { Alert, Button, Stack, TextField } from "@jlopvil/mui-kit";
import { useEffect, useMemo, useState } from "react";
import { useActionState } from "react";
import { useParams } from "next/navigation";
import { useRouter } from "@/app/use-loading-router";
import { Box, Divider, MenuItem, Tab, Tabs } from "@mui/material";
import { createClassSession, type ClassActionState } from "../actions";
import { useTranslations } from "next-intl";
import BoPage from "../../../components/BoPage";
import BoCard from "../../../components/BoCard";
import ManageBookingsAdmin from "../components/ManageBookingsAdmin";

const initialState: ClassActionState = { ok: true };

export default function NewClassPage() {
  const t = useTranslations("bo.boNewClass");

  const today = useMemo(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }, []);

  const [startDate, setStartDate] = useState(today);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [type, setType] = useState<"COMUN" | "PRIVADA">("COMUN");
  const [recurrence, setRecurrence] = useState<"3m" | "6m" | "9m" | "12m">(
    "3m",
  );

  const router = useRouter();
  const params = useParams();
  const locale = (params?.locale as string) || "es";

  const [state, formAction, isPending] = useActionState(
    createClassSession.bind(null, locale),
    initialState,
  );

  const [tab, setTab] = useState(0);

  useEffect(() => {
    if (state.ok && state.classId) {
      router.push(`/${locale}/bo/classes/${state.classId}/edit`);
      router.refresh();
    }
  }, [state, router, locale]);

  return (
    <BoPage title={t("title")} backHref="/bo/classes" maxWidth={900}>
      <BoCard>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          aria-label="tabs nueva clase"
          sx={{ px: 1 }}
        >
          <Tab label="Crear" />
          <Tab label="Reservas" />
        </Tabs>
        <Divider sx={{ mb: 2 }} />

        <Box component="form" action={formAction} hidden={tab !== 0}>
          <Stack spacing={2}>
            {state.ok === false && (state.formError || state.fieldErrors) && (
              <Alert severity="error">
                {state.formError ?? t("errors.reviewFields")}
              </Alert>
            )}

            <TextField
              name="title"
              label={t("fields.title")}
              required
              error={state.ok === false && !!state.fieldErrors?.title}
              helperText={
                state.ok === false ? state.fieldErrors?.title?.[0] : ""
              }
            />

            <TextField
              name="type"
              label={t("fields.type")}
              select
              required
              value={type}
              onChange={(e) => setType(e.target.value as typeof type)}
              error={state.ok === false && !!state.fieldErrors?.type}
              helperText={
                state.ok === false
                  ? state.fieldErrors?.type?.[0]
                  : t("fields.typeHelp")
              }
            >
              <MenuItem value="COMUN">
                {t("fields.typeOptions.collective")}
              </MenuItem>
              <MenuItem value="PRIVADA">
                {t("fields.typeOptions.private")}
              </MenuItem>
            </TextField>

            {type === "COMUN" ? (
              <TextField
                name="recurrence"
                label={t("fields.recurrence")}
                select
                required
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as typeof recurrence)}
                error={state.ok === false && !!state.fieldErrors?.recurrence}
                helperText={
                  state.ok === false
                    ? state.fieldErrors?.recurrence?.[0]
                    : t("fields.recurrenceHelp")
                }
              >
                <MenuItem value="3m">
                  {t("fields.recurrenceOptions.m3")}
                </MenuItem>
                <MenuItem value="6m">
                  {t("fields.recurrenceOptions.m6")}
                </MenuItem>
                <MenuItem value="9m">
                  {t("fields.recurrenceOptions.m9")}
                </MenuItem>
                <MenuItem value="12m">
                  {t("fields.recurrenceOptions.y1")}
                </MenuItem>
              </TextField>
            ) : (
              <input type="hidden" name="recurrence" value="" />
            )}

            <TextField name="instructor" label={t("fields.instructor")} />
            <TextField
              name="notes"
              label={t("fields.notes")}
              multiline
              minRows={2}
            />

            <TextField
              name="startDate"
              label={t("fields.startDate")}
              type="date"
              InputLabelProps={{ shrink: true }}
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              inputProps={{ min: today }}
              error={state.ok === false && !!state.fieldErrors?.startDate}
              helperText={
                state.ok === false ? state.fieldErrors?.startDate?.[0] : ""
              }
            />

            <TextField
              name="startTime"
              label={t("fields.startTime")}
              type="time"
              InputLabelProps={{ shrink: true }}
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              error={state.ok === false && !!state.fieldErrors?.startTime}
              helperText={
                state.ok === false ? state.fieldErrors?.startTime?.[0] : ""
              }
            />

            <TextField
              name="endDate_display"
              type="date"
              label={t("fields.endDate")}
              value={startDate}
              disabled
              InputLabelProps={{ shrink: true }}
            />

            <input type="hidden" name="endDate" value={startDate} />

            <TextField
              name="endTime"
              label={t("fields.endTime")}
              type="time"
              InputLabelProps={{ shrink: true }}
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              error={state.ok === false && !!state.fieldErrors?.endTime}
              helperText={
                state.ok === false ? state.fieldErrors?.endTime?.[0] : ""
              }
            />

            <TextField
              name="capacity"
              label={t("fields.capacity")}
              type="number"
              defaultValue={10}
              inputProps={{ min: 1 }}
              required
              error={state.ok === false && !!state.fieldErrors?.capacity}
              helperText={
                state.ok === false ? state.fieldErrors?.capacity?.[0] : ""
              }
            />

            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={isPending}
            >
              {isPending ? t("submit.pending") : t("submit.idle")}
            </Button>
          </Stack>
        </Box>

        <Box hidden={tab !== 1}>
          <ManageBookingsAdmin
            classType={type}
            sessionId=""
            capacity={0}
            bookings={[]}
            clients={[]}
            disabled
          />
        </Box>
      </BoCard>
    </BoPage>
  );
}
