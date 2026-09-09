"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

export default function ChangePasswordCard() {
  const t = useTranslations("account.password");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);
    setSuccess(false);
    if (
      newPassword.length < 8 ||
      new TextEncoder().encode(newPassword).length > 72
    ) {
      setError("INVALID_BODY");
      return;
    }
    if (newPassword !== confirmation) {
      setError("MISMATCH");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const knownErrors = [
          "UNAUTHORIZED",
          "INVALID_BODY",
          "INVALID_CURRENT_PASSWORD",
          "RATE_LIMITED",
          "RATE_LIMIT_UNAVAILABLE",
        ];
        setError(
          knownErrors.includes(data.error) ? data.error : "CHANGE_FAILED",
        );
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmation("");
      setSuccess(true);
    } catch {
      setError("CHANGE_FAILED");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card elevation={0} sx={{ border: "1px solid", borderColor: "divider" }}>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack component="form" onSubmit={onSubmit} spacing={2}>
          <Typography variant="h5" fontWeight={900}>
            {t("title")}
          </Typography>
          <Typography color="text.secondary">{t("description")}</Typography>
          {error && <Alert severity="error">{t(error)}</Alert>}
          {success && (
            <Alert severity="success" role="status">
              {t("success")}
            </Alert>
          )}
          <TextField
            label={t("currentPassword")}
            type="password"
            autoComplete="current-password"
            required
            fullWidth
            disabled={loading}
            value={currentPassword}
            onChange={(event) => {
              setCurrentPassword(event.target.value);
              setSuccess(false);
            }}
          />
          <TextField
            label={t("newPassword")}
            type="password"
            autoComplete="new-password"
            required
            fullWidth
            disabled={loading}
            value={newPassword}
            helperText={t("requirements")}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setSuccess(false);
            }}
          />
          <TextField
            label={t("confirmation")}
            type="password"
            autoComplete="new-password"
            required
            fullWidth
            disabled={loading}
            value={confirmation}
            onChange={(event) => {
              setConfirmation(event.target.value);
              setSuccess(false);
            }}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            endIcon={
              loading ? (
                <CircularProgress size={18} color="inherit" />
              ) : undefined
            }
          >
            {t(loading ? "saving" : "cta")}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
