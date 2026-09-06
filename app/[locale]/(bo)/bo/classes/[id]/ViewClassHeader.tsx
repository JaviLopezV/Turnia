"use client";

import { Button, Stack, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import { useParams } from "next/navigation";
import { useRouter } from "@/app/use-loading-router";
import { Box, IconButton } from "@mui/material";
import { Link } from "@/i18n/navigation";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { deleteClassSession } from "../actions";

type ClassHeader = {
  title: string;
  type: string;
  id: string;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  bookings: Array<unknown>;
};

function fmt(d: Date) {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function ViewClassHeader({ cs }: { cs: ClassHeader }) {
  const router = useRouter();
  const params = useParams();
  const locale = (params?.locale as string) || "es";

  const [isDeleting, setIsDeleting] = React.useState(false);

  const goBack = () => router.push(`/${locale}/bo/classes`);

  async function handleDelete() {
    // eslint-disable-next-line no-alert
    if (!confirm("¿Eliminar esta clase? Esto eliminará también sus reservas."))
      return;
    try {
      setIsDeleting(true);
      await deleteClassSession(locale, cs.id);
      router.push(`/${locale}/bo/classes`);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Stack
      direction={{ xs: "column", lg: "row" }}
      gap={2}
      justifyContent="space-between"
      alignItems={{ xs: "stretch", lg: "center" }}
    >
      <Stack direction="row" alignItems="center" spacing={1}>
        <IconButton onClick={goBack} aria-label={"back"}>
          <ArrowBackIcon />
        </IconButton>
        <Box>
          <Typography variant="h4" fontWeight={800}>
            {cs.title}{" "}
            <Typography component="span" color="text.secondary">
              · {cs.type}
            </Typography>
          </Typography>
          <Typography color="text.secondary">
            {fmt(cs.startsAt)} – {fmt(cs.endsAt)} · Aforo: {cs.capacity} ·
            Inscritos: {cs.bookings.length}
          </Typography>
        </Box>
      </Stack>

      <Stack
        direction="row"
        spacing={1}
        sx={{
          flexShrink: 0,
          "& > *": { flex: { xs: 1, sm: "initial" } },
          "& .MuiButton-root": { width: "100%" },
        }}
      >
        <Link
          href={`/bo/classes/${cs.id}/edit`}
          style={{ textDecoration: "none" }}
        >
          <Button variant="outlined">Editar</Button>
        </Link>

        <Button
          variant="outlined"
          color="error"
          onClick={handleDelete}
          disabled={isDeleting}
        >
          {isDeleting ? "Eliminando…" : "Eliminar"}
        </Button>
      </Stack>
    </Stack>
  );
}
