"use client";

import { Stack, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import { Box, Divider, Paper, Tab, Tabs } from "@mui/material";
import ViewClassHeader from "./ViewClassHeader";
import ManageBookingsAdmin, {
  type BookingRow,
  type ClientOption,
} from "../components/ManageBookingsAdmin";

type ClassSessionView = {
  id: string;
  title: string;
  type: string;
  instructor: string | null;
  notes: string | null;
  startsAt: string; // ISO
  endsAt: string; // ISO
  capacity: number;
  bookings: BookingRow[];
};

export default function ClassDetailTabsClient({
  cs,
  clients,
}: {
  cs: ClassSessionView;
  clients: ClientOption[];
}) {
  const [tab, setTab] = React.useState(0);

  // ViewClassHeader espera Date en startsAt/endsAt.
  const headerCs = React.useMemo(
    () => ({
      ...cs,
      startsAt: new Date(cs.startsAt),
      endsAt: new Date(cs.endsAt),
      bookings: cs.bookings,
    }),
    [cs],
  );

  return (
    <Stack spacing={3} maxWidth={1000}>
      <ViewClassHeader cs={headerCs as any} />

      <Paper variant="outlined">
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          aria-label="tabs clase"
          sx={{ px: 2 }}
        >
          <Tab label="Detalles" />
          <Tab label="Reservas" />
        </Tabs>
        <Divider />

        <Box p={3} hidden={tab !== 0}>
          <Typography fontWeight={800}>Detalles</Typography>
          <Divider sx={{ my: 2 }} />

          <Stack spacing={1}>
            {cs.instructor && (
              <Typography>
                <b>Instructor/a:</b> {cs.instructor}
              </Typography>
            )}
            {cs.notes && (
              <Typography>
                <b>Notas:</b> {cs.notes}
              </Typography>
            )}
            {!cs.instructor && !cs.notes && (
              <Typography color="text.secondary">
                No hay detalles adicionales.
              </Typography>
            )}
          </Stack>
        </Box>

        <Box p={3} hidden={tab !== 1}>
          <ManageBookingsAdmin
            classType={cs.type}
            sessionId={cs.id}
            capacity={cs.capacity}
            bookings={cs.bookings}
            clients={clients}
          />
        </Box>
      </Paper>
    </Stack>
  );
}
