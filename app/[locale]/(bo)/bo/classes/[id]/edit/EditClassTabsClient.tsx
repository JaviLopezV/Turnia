"use client";

import * as React from "react";
import { Box, Divider, Tab, Tabs } from "@mui/material";
import EditClassForm from "./EditClassForm";
import ManageBookingsAdmin, {
  type BookingRow,
  type ClientOption,
} from "../../components/ManageBookingsAdmin";

export default function EditClassTabsClient({
  session,
  bookings,
  clients,
}: {
  session: {
    id: string;
    title: string;
    type: string;
    instructor: string | null;
    notes: string | null;
    startsAt: Date;
    endsAt: Date;
    capacity: number;
  };
  bookings: BookingRow[];
  clients: ClientOption[];
}) {
  const [tab, setTab] = React.useState(0);

  return (
    <Box>
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        aria-label="tabs editar clase"
        sx={{ px: 1 }}
      >
        <Tab label="Editar" />
        <Tab label="Reservas" />
      </Tabs>
      <Divider sx={{ mb: 2 }} />

      <Box hidden={tab !== 0}>
        <EditClassForm session={session} />
      </Box>

      <Box hidden={tab !== 1}>
        <ManageBookingsAdmin
          classType={session.type}
          sessionId={session.id}
          capacity={session.capacity}
          bookings={bookings}
          clients={clients}
        />
      </Box>
    </Box>
  );
}
