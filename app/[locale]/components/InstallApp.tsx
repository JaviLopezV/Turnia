"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";
import InstallMobileIcon from "@mui/icons-material/InstallMobile";

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallApp() {
  const t = useTranslations("installApp");
  const prompt = useRef<InstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [ios, setIos] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [secureContext, setSecureContext] = useState(true);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    const mobileViewport = window.matchMedia("(max-width: 900px)");
    const touchInput = window.matchMedia("(pointer: coarse)");
    const navigatorWithStandalone = navigator as Navigator & {
      standalone?: boolean;
    };
    const isIos =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isMobile = () =>
      isIos ||
      /Android/.test(navigator.userAgent) ||
      mobileViewport.matches ||
      touchInput.matches;
    const updateVisibility = () =>
      setVisible(
        isMobile() &&
          !standalone.matches &&
          !navigatorWithStandalone.standalone,
      );
    const onPrompt = (event: Event) => {
      if (
        !isMobile() ||
        standalone.matches ||
        navigatorWithStandalone.standalone
      )
        return;
      event.preventDefault();
      prompt.current = event as InstallPromptEvent;
    };
    const onInstalled = () => {
      prompt.current = null;
      setVisible(false);
      setHelpOpen(false);
    };
    const initialFrame = requestAnimationFrame(() => {
      setIos(isIos);
      setSecureContext(window.isSecureContext);
      updateVisibility();
    });
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    standalone.addEventListener("change", updateVisibility);
    mobileViewport.addEventListener("change", updateVisibility);
    touchInput.addEventListener("change", updateVisibility);
    return () => {
      cancelAnimationFrame(initialFrame);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      standalone.removeEventListener("change", updateVisibility);
      mobileViewport.removeEventListener("change", updateVisibility);
      touchInput.removeEventListener("change", updateVisibility);
    };
  }, []);

  const install = async () => {
    const pendingPrompt = prompt.current;
    if (!pendingPrompt) {
      setHelpOpen(true);
      return;
    }
    prompt.current = null;
    setInstalling(true);
    try {
      await pendingPrompt.prompt();
      const choice = await pendingPrompt.userChoice;
      if (choice.outcome === "accepted") setVisible(false);
    } catch {
      setHelpOpen(true);
    } finally {
      setInstalling(false);
    }
  };

  if (!visible) return null;

  return (
    <>
      <Button
        variant="outlined"
        color="inherit"
        size="small"
        aria-label={t("button")}
        startIcon={<InstallMobileIcon />}
        onClick={install}
        disabled={installing}
        sx={{ minHeight: 44, flexShrink: 0, whiteSpace: "nowrap" }}
      >
        {t("shortButton")}
      </Button>
      <Dialog
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        aria-labelledby="install-app-title"
        aria-describedby="install-app-description"
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle id="install-app-title">{t("title")}</DialogTitle>
        <DialogContent>
          <DialogContentText id="install-app-description">
            {t(!secureContext ? "insecure" : ios ? "ios" : "android")}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHelpOpen(false)}>{t("close")}</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
