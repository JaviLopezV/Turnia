"use client";

import { Stack, Typography } from "@jlopvil/mui-kit";
import { Box } from "@mui/material";
import { Link, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useStore } from "@nanostores/react";
import { $legalFooter } from "@/app/stores/sharedStore";
const drawerWidth = 260;
export default function LegalFooter({
  hasSidebar = false,
}: {
  hasSidebar?: boolean;
}) {
  const pathname = usePathname();
  const withSidebar = hasSidebar || pathname.startsWith("/bo/");
  const t = useTranslations("legal.footer");
  const docs = useTranslations("legalDocs");
  const legalFooter = useStore($legalFooter);
  const year = new Date().getFullYear();

  if (!legalFooter.active || pathname === "/") return null;

  return (
    <Box
      component="footer"
      sx={{
        textAlign: "center",
        px: 2,
        py: { xs: 2, sm: 3 },
        mt: { xs: 4, sm: 6 },
        borderTop: "1px solid",
        borderColor: "divider",
        color: "text.secondary",
        backgroundColor: "background.paper",
        ml: withSidebar ? { md: `${drawerWidth}px`, xs: 0 } : 0,
        width: withSidebar
          ? { md: `calc(100% - ${drawerWidth}px)`, xs: "100%" }
          : "100%",
      }}
    >
      <Stack
        direction="row"
        gap={{ xs: 0.5, sm: 2 }}
        justifyContent="center"
        flexWrap="wrap"
        sx={{
          "& a": {
            display: "inline-flex",
            alignItems: "center",
            minHeight: 44,
            color: "inherit",
            textDecoration: "none",
            fontSize: 14,
          },
          "& a:hover": { textDecoration: "underline" },
        }}
      >
        <Link href="/legal/legal-notice">{t("legalNotice")}</Link>
        <Link href="/legal/privacy">{t("privacy")}</Link>
        <Link href="/legal/cookies">{t("cookies")}</Link>
        <Link href="/legal/processing">{docs("processingTitle")}</Link>
        <Link href="/legal/use-terms">{t("useTerms")}</Link>
        <Link href="/legal/terms-and-conditions">
          {t("termsAndConditions")}
        </Link>
      </Stack>

      <Typography variant="caption" display="block" sx={{ mt: 1 }}>
        {t("copyright", { year })}
      </Typography>
    </Box>
  );
}
