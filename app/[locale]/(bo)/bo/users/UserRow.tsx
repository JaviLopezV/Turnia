// app/[locale]/(bo)/bo/users/UserRow.tsx
"use client";

import { Button, Stack, Typography } from "@jlopvil/mui-kit";
import { Link } from "@/i18n/navigation";
import { Avatar, Box, Chip, Divider, MenuItem, Select } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { useTranslations } from "next-intl";
import { setUserDisabled, setUserRole } from "./actions";
import type { BoUserItem, Role } from "./types";

type Props = {
  locale: string;
  actorRole: Role;
  actorId: string;
  user: BoUserItem;
};

function canDisableTarget(actorRole: Role, targetRole: Role) {
  if (actorRole === "SUPERADMIN") return true;
  if (actorRole === "ADMIN") return targetRole === "CLIENT";
  return false;
}

function canEditRole(actorRole: Role, targetRole: Role) {
  if (actorRole === "SUPERADMIN") return true;
  return actorRole === "ADMIN" && targetRole !== "SUPERADMIN";
}

function roleLabelKey(role: Role) {
  return `roles.${role}` as const;
}

function initials(name: string | null, email: string) {
  const base = (name || email).trim();
  const parts = base.split(/\s+/).filter(Boolean);
  const a = (parts[0]?.[0] ?? email[0] ?? "?").toUpperCase();
  const b = (parts[1]?.[0] ?? parts[0]?.[1] ?? "").toUpperCase();
  return (a + b).slice(0, 2);
}

export default function UserRow({ locale, actorRole, actorId, user }: Props) {
  const t = useTranslations("bo.users");
  const isSelf = user.id === actorId;
  const canDisable = canDisableTarget(actorRole, user.role) && !isSelf;
  const canRoleChange = canEditRole(actorRole, user.role) && !isSelf;

  return (
    <Box sx={{ px: { xs: 2, md: 3 }, py: 2 }}>
      <Stack
        direction="column"
        spacing={{ xs: 1.5, md: 2 }}
        alignItems="stretch"
        justifyContent="space-between"
        sx={{ width: "100%", maxWidth: "100%" }}
      >
        {/* Left: identity */}
        <Stack direction="row" spacing={1.5} alignItems="center" minWidth={0}>
          <Avatar sx={{ width: 40, height: 40, fontWeight: 800 }}>
            {initials(user.name, user.email)}
          </Avatar>

          <Box minWidth={0} sx={{ width: "100%" }}>
            <Typography fontWeight={800} noWrap>
              {user.name || t("noName")}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {user.email}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t("availableClassesLabel", { n: user.availableClasses })} ·{" "}
              {t("availablePrivateClassesLabel", {
                n: user.availablePrivateClasses,
              })}
            </Typography>
          </Box>
        </Stack>

        {/* Middle: meta */}
        <Stack
          direction="row"
          gap={1}
          alignItems="center"
          flexWrap="wrap"
          justifyContent="flex-start"
          sx={{ minWidth: 0 }}
        >
          <Chip
            size="small"
            label={t(roleLabelKey(user.role) as any)}
            variant="outlined"
          />
          <Chip
            size="small"
            label={user.disabled ? t("status.disabled") : t("status.enabled")}
            color={user.disabled ? "warning" : "success"}
            variant="outlined"
            icon={
              user.disabled ? <BlockOutlinedIcon /> : <CheckCircleOutlineIcon />
            }
          />
          {isSelf && (
            <Chip size="small" label={t("selfProtected")} variant="outlined" />
          )}
        </Stack>

        {/* Right: actions (responsive) */}
        <Box sx={{ width: { xs: "100%", md: "auto" } }}>
          <Stack
            direction="row"
            gap={1}
            flexWrap="wrap"
            alignItems="center"
            justifyContent="flex-start"
            sx={{ width: "100%" }}
          >
            <Box sx={{ width: { xs: "100%", sm: "auto" } }}>
              <form
                action={setUserDisabled.bind(null, locale, user.id)}
                style={{ width: "100%" }}
              >
                <input
                  type="hidden"
                  name="disabled"
                  value={user.disabled ? "false" : "true"}
                />
                <Button
                  fullWidth
                  size="small"
                  type="submit"
                  disabled={!canDisable}
                  variant="outlined"
                  startIcon={
                    user.disabled ? (
                      <CheckCircleOutlineIcon />
                    ) : (
                      <BlockOutlinedIcon />
                    )
                  }
                  sx={{ width: { xs: "100%", sm: "auto" } }}
                >
                  {user.disabled ? t("actions.enable") : t("actions.disable")}
                </Button>
              </form>
            </Box>

            {actorRole === "SUPERADMIN" ? (
              <Box sx={{ width: { xs: "100%", sm: "auto" } }}>
                <form
                  action={setUserRole.bind(null, locale, user.id)}
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    flexWrap: "wrap",
                    width: "100%",
                  }}
                >
                  <Select
                    name="role"
                    defaultValue={user.role}
                    size="small"
                    disabled={isSelf}
                    sx={{
                      width: { xs: "100%", sm: "auto" },
                      minWidth: { xs: 0, sm: 170 },
                      flex: { xs: "1 1 220px", sm: "0 0 auto" },
                    }}
                  >
                    <MenuItem value="SUPERADMIN">
                      {t("roles.SUPERADMIN")}
                    </MenuItem>
                    <MenuItem value="ADMIN">{t("roles.ADMIN")}</MenuItem>
                    <MenuItem value="CLIENT">{t("roles.CLIENT")}</MenuItem>
                  </Select>

                  <Button
                    fullWidth
                    size="small"
                    type="submit"
                    disabled={isSelf}
                    variant="contained"
                    sx={{ width: { xs: "100%", sm: "auto" } }}
                  >
                    {t("actions.saveRole")}
                  </Button>
                </form>
              </Box>
            ) : (
              <Box sx={{ width: { xs: "100%", sm: "auto" } }}>
                <form
                  action={setUserRole.bind(null, locale, user.id)}
                  style={{ width: "100%" }}
                >
                  <input
                    type="hidden"
                    name="role"
                    value={user.role === "ADMIN" ? "CLIENT" : "ADMIN"}
                  />
                  <Button
                    fullWidth
                    size="small"
                    type="submit"
                    disabled={!canRoleChange}
                    variant="outlined"
                    startIcon={<AdminPanelSettingsOutlinedIcon />}
                    sx={{ width: { xs: "100%", sm: "auto" } }}
                  >
                    {user.role === "ADMIN"
                      ? t("actions.removeAdmin")
                      : t("actions.makeAdmin")}
                  </Button>
                </form>
              </Box>
            )}

            <Box sx={{ width: { xs: "100%", sm: "auto" } }}>
              <Link
                href={`/bo/users/${user.id}`}
                style={{
                  textDecoration: "none",
                  width: "100%",
                  display: "block",
                }}
              >
                <Button
                  fullWidth
                  size="small"
                  variant="text"
                  startIcon={<VisibilityOutlinedIcon />}
                  sx={{ width: { xs: "100%", sm: "auto" } }}
                >
                  {t("actions.view")}
                </Button>
              </Link>
            </Box>

            <Box sx={{ width: { xs: "100%", sm: "auto" } }}>
              <Link
                href={`/bo/users/${user.id}/edit`}
                style={{
                  textDecoration: "none",
                  width: "100%",
                  display: "block",
                }}
              >
                <Button
                  fullWidth
                  size="small"
                  variant="text"
                  startIcon={<EditOutlinedIcon />}
                  sx={{ width: { xs: "100%", sm: "auto" } }}
                >
                  {t("actions.edit")}
                </Button>
              </Link>
            </Box>
          </Stack>
        </Box>
      </Stack>

      <Divider sx={{ mt: 2 }} />
    </Box>
  );
}
