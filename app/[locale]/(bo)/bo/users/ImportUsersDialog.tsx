"use client";

import { useState, useRef } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { importUsers } from "./actions";
import { MAX_IMPORT_BYTES } from "@/app/lib/user-import";

export default function ImportUsersDialog({
  locale,
  actorRole,
}: {
  locale: string;
  actorRole: string;
}) {
  const t = useTranslations("bo.users.import");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof importUsers>
  > | null>(null);
  if (actorRole !== "ADMIN" && actorRole !== "SUPERADMIN") return null;

  async function submit() {
    if (!file || busy.current) return;
    busy.current = true;
    setPending(true);
    setResult(null);
    try {
      const data = new FormData();
      data.set("file", file);
      const response = await importUsers(locale, data);
      setResult(response);
      if (response.ok) {
        setFile(null);
        router.refresh();
      }
    } catch {
      setResult({ ok: false, error: "saveFailed" });
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<UploadFileIcon />}
        onClick={() => {
          setOpen(true);
          setFile(null);
          setResult(null);
        }}
      >
        {t("button")}
      </Button>
      <Dialog
        open={open}
        onClose={() => {
          if (!busy.current) setOpen(false);
        }}
        fullWidth
        maxWidth="sm"
        aria-labelledby="import-users-title"
      >
        <DialogTitle id="import-users-title">{t("title")}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography>{t("description")}</Typography>
            <Typography variant="body2">{t("fields")}</Typography>
            <Typography variant="body2">
              {t(actorRole === "SUPERADMIN" ? "superadminRoles" : "adminRoles")}
            </Typography>
            <Alert severity="info">{t("atomic")}</Alert>
            <Typography variant="body2">{t("access")}</Typography>
            <Button
              component="a"
              href="/examples/users-import.json"
              download="usuarios-ejemplo.json"
              variant="outlined"
            >
              {t("download")}
            </Button>
            <Box>
              <Typography
                component="label"
                htmlFor="users-json-file"
                display="block"
                gutterBottom
              >
                {t("file")}
              </Typography>
              <input
                key={result?.ok ? "success" : "select"}
                id="users-json-file"
                type="file"
                accept=".json,application/json"
                disabled={pending}
                onChange={(e) => {
                  const selected = e.target.files?.[0] ?? null;
                  setResult(null);
                  if (
                    selected &&
                    (selected.size === 0 ||
                      selected.size > MAX_IMPORT_BYTES ||
                      !selected.name.toLowerCase().endsWith(".json"))
                  ) {
                    setFile(null);
                    setResult({ ok: false, error: "invalidFile" });
                  } else setFile(selected);
                }}
                style={{ maxWidth: "100%" }}
              />
            </Box>
            {result &&
              (result.ok ? (
                <Alert severity="success">
                  {t("success", { count: result.count })}
                </Alert>
              ) : (
                <Alert severity="error" sx={{ overflowWrap: "anywhere" }}>
                  {t(`errors.${result.error}`)}
                  {"details" in result && result.details
                    ? ` (${result.details})`
                    : ""}
                </Alert>
              ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={pending} onClick={() => setOpen(false)}>
            {t("close")}
          </Button>
          <Button
            variant="contained"
            disabled={!file || pending}
            onClick={submit}
          >
            {t(pending ? "importing" : "submit")}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
