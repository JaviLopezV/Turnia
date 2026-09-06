"use client";

import { Button, Typography } from "@jlopvil/mui-kit";
import { Box } from "@mui/material";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

export default function CookieBanner() {
  const t = useTranslations("cookies.banner");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("cookiesAccepted")) setOpen(true);
  }, []);

  if (!open) return null;

  return (
    <Box
      sx={{
        position: "sticky",
        bottom: 0,
        left: 0,
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        alignItems: { xs: "stretch", sm: "center" },
        gap: 2,
        maxHeight: "45dvh",
        overflowY: "auto",
        width: "100%",
        color: "white",
        bgcolor: "black",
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
        sx={{ flexShrink: 0, alignSelf: { xs: "stretch", sm: "center" } }}
        variant="contained"
        onClick={() => {
          localStorage.setItem("cookiesAccepted", "true");
          setOpen(false);
        }}
      >
        {t("accept")}
      </Button>
    </Box>
  );
}
