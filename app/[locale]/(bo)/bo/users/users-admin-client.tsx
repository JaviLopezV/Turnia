// app/[locale]/(bo)/bo/users/UsersAdminClient.tsx
"use client";

import { Stack, TextField, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import {
  Box,
  Chip,
  Divider,
  IconButton,
  Paper,
  Tab,
  Tabs,
  Tooltip,
  InputAdornment,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import ClearIcon from "@mui/icons-material/Clear";
import SearchIcon from "@mui/icons-material/Search";
import { useTranslations } from "next-intl";

import type { BoUserItem, Role, RoleFilter } from "./types";
import BoTableCard from "../../components/BoTableCard";
import UserRow from "./UserRow";

type Props = {
  locale: string;
  actorRole: Role;
  actorId: string;
  users: BoUserItem[];
};

function roleLabelKey(role: RoleFilter) {
  if (role === "ALL") return "filters.allRoles" as const;
  return `roles.${role}` as const;
}

type TabFilter = "ALL" | "DISABLED" | Role;

export default function UsersAdminClient({
  locale,
  actorRole,
  actorId,
  users,
}: Props) {
  const t = useTranslations("bo.users");
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm")); // <600px aprox

  const [tab, setTab] = React.useState<TabFilter>("ALL");
  const [q, setQ] = React.useState("");

  const stats = React.useMemo(() => {
    const total = users.length;
    const byRole = { SUPERADMIN: 0, ADMIN: 0, CLIENT: 0 } as Record<
      Role,
      number
    >;
    const disabled = users.reduce((acc, u) => acc + (u.disabled ? 1 : 0), 0);
    for (const u of users) byRole[u.role] += 1;
    return { total, disabled, byRole };
  }, [users]);

  const filtered = React.useMemo(() => {
    const qNorm = q.trim().toLowerCase();

    return users
      .filter((u) => {
        if (tab === "DISABLED") {
          if (!u.disabled) return false;
        } else if (tab !== "ALL") {
          if (u.role !== tab) return false;
        }

        if (!qNorm) return true;
        const hay = `${u.email} ${u.name ?? ""}`.toLowerCase();
        return hay.includes(qNorm);
      })
      .sort((a, b) => {
        if (a.role !== b.role) return a.role.localeCompare(b.role);
        return a.email.localeCompare(b.email);
      });
  }, [q, tab, users]);

  const reset = () => {
    setTab("ALL");
    setQ("");
  };

  const filterItems = React.useMemo(
    () =>
      [
        {
          value: "ALL" as const,
          label: `${t(roleLabelKey("ALL") as any)}: ${stats.total}`,
        },
        {
          value: "SUPERADMIN" as const,
          label: `${t(roleLabelKey("SUPERADMIN") as any)}: ${stats.byRole.SUPERADMIN}`,
        },
        {
          value: "ADMIN" as const,
          label: `${t(roleLabelKey("ADMIN") as any)}: ${stats.byRole.ADMIN}`,
        },
        {
          value: "CLIENT" as const,
          label: `${t(roleLabelKey("CLIENT") as any)}: ${stats.byRole.CLIENT}`,
        },
        {
          value: "DISABLED" as const,
          label: `${t("filters.disabled")}: ${stats.disabled}`,
        },
      ] as const,
    [stats, t],
  );

  return (
    <Stack spacing={2} sx={{ width: "100%", maxWidth: "100%" }}>
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 1.5, sm: 2 },
          position: { xs: "static", md: "sticky" },
          top: 64,
          zIndex: 10,
          bgcolor: "background.paper",
          backdropFilter: "blur(8px)",
          width: "100%",
          maxWidth: "100%",
        }}
      >
        <Stack spacing={1.5} sx={{ width: "100%", maxWidth: "100%" }}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", md: "center" }}
            gap={1.5}
            sx={{ width: "100%", maxWidth: "100%" }}
          >
            {/* ✅ Mobile: Chips wrap (no se cortan nunca) */}
            {isMobile ? (
              <Stack
                direction="row"
                gap={1}
                flexWrap="wrap"
                sx={{ width: "100%" }}
              >
                {filterItems.map((f) => (
                  <Chip
                    key={f.value}
                    label={f.label}
                    clickable
                    onClick={() => setTab(f.value)}
                    color={tab === f.value ? "primary" : "default"}
                    variant={tab === f.value ? "filled" : "outlined"}
                    size="small"
                    sx={{
                      maxWidth: "100%",
                      "& .MuiChip-label": {
                        whiteSpace: "nowrap",
                      },
                    }}
                  />
                ))}
              </Stack>
            ) : (
              /* ✅ Desktop: Tabs scrollable */
              <Box sx={{ width: "100%", maxWidth: "100%", overflowX: "auto" }}>
                <Tabs
                  value={tab}
                  onChange={(_, v) => setTab(v)}
                  variant="scrollable"
                  scrollButtons="auto"
                  allowScrollButtonsMobile
                  sx={{
                    width: "100%",
                    minHeight: 40,
                    "& .MuiTabs-flexContainer": { gap: 0.5 },
                    "& .MuiTab-root": {
                      minHeight: 40,
                      minWidth: "auto",
                      px: 1.5,
                      whiteSpace: "nowrap",
                    },
                  }}
                >
                  {filterItems.map((f) => (
                    <Tab key={f.value} value={f.value} label={f.label} />
                  ))}
                </Tabs>
              </Box>
            )}

            <Stack
              direction="row"
              gap={1}
              alignItems="center"
              justifyContent="flex-end"
            >
              <Tooltip title={t("filters.reset")}>
                <span>
                  <IconButton onClick={reset} size="small" aria-label="Reset">
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          </Stack>

          <Divider />

          <TextField
            fullWidth
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("filters.searchPlaceholder")}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        </Stack>
      </Paper>

      <BoTableCard
        isEmpty={filtered.length === 0}
        empty={t("empty")}
        header={
          <Typography variant="subtitle2" fontWeight={800}>
            {filtered.length}{" "}
            {filtered.length === 1 ? t("filters.user") : t("filters.users")}
          </Typography>
        }
      >
        <Box sx={{ width: "100%", maxWidth: "100%" }}>
          {filtered.map((u) => (
            <UserRow
              key={u.id}
              locale={locale}
              actorRole={actorRole}
              actorId={actorId}
              user={u}
            />
          ))}
        </Box>
      </BoTableCard>
    </Stack>
  );
}
