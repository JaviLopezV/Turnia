import * as React from "react";
import { Box, IconButton, Stack, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

type Props = {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  backHref?: string;
  maxWidth?: number | string;
  children: React.ReactNode;
};

export default function BoPage({
  title,
  subtitle,
  actions,
  backHref,
  maxWidth,
  children,
}: Props) {
  const t = useTranslations("common");

  return (
    <Stack spacing={3} sx={maxWidth ? { maxWidth } : undefined}>
      <Stack
        spacing={1}
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "flex-start", sm: "center" }}
        justifyContent="space-between"
      >
        <Stack direction="row" spacing={1} alignItems="center">
          {backHref ? (
            <Link
              href={backHref}
              aria-label={t("back")}
              style={{ display: "inline-flex", alignItems: "center" }}
            >
              <IconButton component="span" size="small">
                <ArrowBackIcon />
              </IconButton>
            </Link>
          ) : null}

          <Box sx={{ minWidth: 0 }}>
            <Typography component="h1" variant="h4" fontWeight={800}>
              {title}
            </Typography>
            {subtitle ? (
              <Typography color="text.secondary">{subtitle}</Typography>
            ) : null}
          </Box>
        </Stack>

        {actions ? (
          <Box
            sx={{
              width: { xs: "100%", sm: "auto" },
              flexShrink: 0,
              "& .MuiButton-root": { width: { xs: "100%", sm: "auto" } },
            }}
          >
            {actions}
          </Box>
        ) : null}
      </Stack>

      {children}
    </Stack>
  );
}
