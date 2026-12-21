"use client";

import { Button, Typography } from "@jlopvil/mui-kit";
import { Box } from "@mui/material";
import { useSyncExternalStore, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

const key = "turnia-notice-v3";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}
function needsNotice() {
  try {
    return !localStorage.getItem(key);
  } catch {
    return true;
  }
}
export default function CookieBanner() {
  const t = useTranslations("cookies.banner");
  const [dismissed, setDismissed] = useState(false);
  const open = useSyncExternalStore(subscribe, needsNotice, () => false);
  if (!open || dismissed) return null;

  return (
    <Box
      sx={{
        position: "sticky",
        bottom: 10,
        mx: "auto",
        borderRadius: "16px",
        boxShadow: 6,
        left: 0,
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        alignItems: { xs: "stretch", sm: "center" },
        gap: 1.5,
        maxHeight: "45dvh",
        overflowY: "auto",
        width: "min(920px, 94%)",
        color: "white",
        bgcolor: "var(--turnia-navy)",
        borderTop: "1px solid",
        borderColor: "divider",
        p: 2,
        pb: "max(16px, env(safe-area-inset-bottom))",
        zIndex: 2000,
      }}
    >
      <Typography variant="body2" sx={{ color: "white" }}>
        {t.rich("text", {
          link: (chunks) => (
            <Link
              href="/legal/cookies"
              style={{ color: "inherit", textDecoration: "underline" }}
            >
              {chunks}
            </Link>
          ),
        })}
      </Typography>

      <Button
        size="small"
        sx={{
          bgcolor: "var(--turnia-lavender)",
          color: "var(--turnia-navy)",
          "&:hover": { bgcolor: "#fff" },
          flexShrink: 0,
          alignSelf: { xs: "stretch", sm: "center" },
        }}
        variant="contained"
        onClick={() => {
          try {
            localStorage.setItem(key, "true");
            localStorage.removeItem("turnia-notice-v2");
          } catch {
            /* Storage is optional. */
          }
          setDismissed(true);
        }}
      >
        {t("accept")}
      </Button>
    </Box>
  );
}
