"use client";

import { Alert, Button, Stack, TextField, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import { Autocomplete, Box, Divider } from "@mui/material";
import { useParams } from "next/navigation";
import { useRouter } from "@/app/use-loading-router";
import BookingsAdminClient from "../[id]/BookingsAdminClient";
import { createBookingAsAdmin } from "../actions";

export type ClientOption = {
  id: string;
  name: string | null;
  email: string;
  availableClasses: number;
  availablePrivateClasses: number;
};

export type BookingRow = {
  id: string;
  createdAt: string;
  attended: boolean;
  attendedAt: string | null;
  user: {
    id: string;
    name: string | null;
    email: string;
  };
};

export default function ManageBookingsAdmin({
  sessionId,
  capacity,
  classType,
  bookings,
  clients,
  disabled,
}: {
  sessionId: string;
  capacity: number;
  classType: string;
  bookings: BookingRow[];
  clients: ClientOption[];
  disabled?: boolean;
}) {
  const router = useRouter();
  const params = useParams();
  const locale = (params?.locale as string) || "es";

  const bookedUserIds = React.useMemo(
    () => new Set(bookings.map((b) => b.user.id)),
    [bookings],
  );

  const creditField =
    classType === "PRIVADA" ? "availablePrivateClasses" : "availableClasses";
  const freeSpots = Math.max(0, capacity - bookings.length);

  const options = React.useMemo(() => {
    // Mostramos primero a quien tenga créditos.
    const sorted = [...clients].sort((a, b) => {
      const ac = a[creditField] ?? 0;
      const bc = b[creditField] ?? 0;
      if (ac === bc) return (a.email ?? "").localeCompare(b.email ?? "");
      return bc - ac;
    });
    return sorted;
  }, [clients, creditField]);

  const [selected, setSelected] = React.useState<ClientOption | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const isDisabled = !!disabled;

  function optionLabel(o: ClientOption) {
    const name = o.name?.trim() ? o.name.trim() : "(Sin nombre)";
    const credits = o[creditField] ?? 0;
    return `${name} · ${o.email} · ${credits} ${classType === "PRIVADA" ? "privadas" : "comunes"}`;
  }

  function optionDisabled(o: ClientOption) {
    if (bookedUserIds.has(o.id)) return true;
    if ((o[creditField] ?? 0) <= 0) return true;
    if (freeSpots <= 0) return true;
    return false;
  }

  function humanizeError(code: string) {
    switch (code) {
      case "OVERLAPPING_CLASS":
        return "El cliente ya tiene una reserva en ese horario.";
      case "RETRY_REQUIRED":
        return "Hay otras reservas en curso. Inténtalo de nuevo.";
      case "FULL":
        return "La clase está completa.";
      case "PAST_CLASS":
        return "No se pueden reservar clases pasadas.";
      case "ALREADY_BOOKED":
        return "Ese cliente ya está inscrito en esta clase.";
      case "NO_CLASSES":
        return "El cliente no tiene créditos disponibles.";
      case "USER_NOT_FOUND":
      case "USER_INACTIVE":
      case "USER_NOT_CLIENT":
        return "El usuario seleccionado no es un cliente válido.";
      default:
        return "No se pudo crear la reserva.";
    }
  }

  async function handleCreate() {
    if (!selected) return;
    setError(null);
    setBusy(true);
    try {
      const res = await createBookingAsAdmin(locale, sessionId, selected.id);
      if (!res.ok) {
        setError(humanizeError(res.error));
        return;
      }
      setSelected(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography fontWeight={800}>Añadir cliente</Typography>
        <Typography variant="body2" color="text.secondary">
          Plazas libres: {freeSpots} / {capacity}.
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Autocomplete
          sx={{ flex: 1, minWidth: 0 }}
          options={options}
          value={selected}
          onChange={(_, v) => setSelected(v)}
          getOptionLabel={optionLabel}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          getOptionDisabled={optionDisabled}
          disabled={isDisabled}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Cliente"
              placeholder="Buscar por nombre o email"
            />
          )}
        />

        <Button
          variant="contained"
          disabled={busy || isDisabled || !selected || optionDisabled(selected)}
          onClick={handleCreate}
          sx={{ minWidth: { xs: 0, sm: 160 }, flexShrink: 0 }}
        >
          {busy ? "Reservando…" : "Reservar"}
        </Button>
      </Stack>

      {isDisabled && (
        <Alert severity="info">
          Guarda la clase para poder gestionar reservas.
        </Alert>
      )}

      <Divider />

      <Box>
        <Typography fontWeight={800} sx={{ mb: 1 }}>
          Inscritos
        </Typography>
        <BookingsAdminClient bookings={bookings} />
      </Box>
    </Stack>
  );
}
