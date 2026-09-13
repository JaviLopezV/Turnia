"use client";

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";
import { useTranslations } from "next-intl";

export default function CancelBookingDialog({
  open,
  detail,
  onClose,
  onConfirm,
}: {
  open: boolean;
  detail: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const t = useTranslations("bookingConfirmation");
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="cancel-booking-title"
      aria-describedby="cancel-booking-description"
    >
      <DialogTitle id="cancel-booking-title">{t("title")}</DialogTitle>
      <DialogContent>
        <DialogContentText
          sx={{ fontWeight: 700, color: "text.primary", mb: 1 }}
        >
          {detail}
        </DialogContentText>
        <DialogContentText id="cancel-booking-description">
          {t("body")}
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="contained" autoFocus>
          {t("keep")}
        </Button>
        <Button onClick={onConfirm} color="error" variant="outlined">
          {t("confirm")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
