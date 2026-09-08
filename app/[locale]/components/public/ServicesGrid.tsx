"use client";
import { Box, Card, CardContent, Stack, Typography } from "@mui/material";
import SelfImprovementRounded from "@mui/icons-material/SelfImprovementRounded";
import { useTranslations } from "next-intl";
export default function ServicesGrid() {
  const t = useTranslations("publicSite.services");
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
        gap: 3,
      }}
    >
      {["group", "private", "booking"].map((key) => (
        <Card key={key} variant="outlined">
          <CardContent sx={{ p: 3 }}>
            <Stack spacing={2}>
              <SelfImprovementRounded color="primary" sx={{ fontSize: 36 }} />
              <Typography component="h3" variant="h5" fontWeight={700}>
                {t(`${key}.title`)}
              </Typography>
              <Typography color="text.secondary">{t(`${key}.body`)}</Typography>
            </Stack>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}
