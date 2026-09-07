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
import { importClasses } from "./actions";
import { MAX_CLASS_IMPORT_BYTES } from "@/app/lib/class-import";

export default function ImportClassesDialog({
  locale,
  actorRole,
}: {
  locale: string;
  actorRole: string;
}) {
  const t = useTranslations("bo.boClasses.import");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof importClasses>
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
      const response = await importClasses(locale, data);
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
        aria-labelledby="import-classes-title"
      >
        <DialogTitle id="import-classes-title">{t("title")}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography>{t("description")}</Typography>
            <Typography variant="body2">{t("fields")}</Typography>
            <Typography variant="body2">{t("dates")}</Typography>
            <Alert severity="info">{t("atomic")}</Alert>
            <Typography variant="body2">{t("sessions")}</Typography>
            <Button
              component="a"
              href="/examples/classes-import.json"
              download="clases-ejemplo.json"
              variant="outlined"
            >
              {t("download")}
            </Button>
            <Box>
              <Typography
                component="label"
                htmlFor="classes-json-file"
                display="block"
                gutterBottom
              >
                {t("file")}
              </Typography>
              <input
                key={result?.ok ? "success" : "select"}
                id="classes-json-file"
                type="file"
                accept=".json,application/json"
                disabled={pending}
                onChange={(e) => {
                  const selected = e.target.files?.[0] ?? null;
                  setResult(null);
                  if (
                    selected &&
                    (selected.size === 0 ||
                      selected.size > MAX_CLASS_IMPORT_BYTES ||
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
