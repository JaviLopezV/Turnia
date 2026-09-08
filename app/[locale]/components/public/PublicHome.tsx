"use client";
import {
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import PageIntro from "./PageIntro";
import ServicesGrid from "./ServicesGrid";
export default function PublicHome() {
  const t = useTranslations("publicSite");
  const auth = useTranslations("auth");
  return (
    <>
      <Box
        sx={{
          background:
            "radial-gradient(ellipse at top left, rgba(255,0,128,.10), transparent 65%)",
        }}
      >
        <Container
          maxWidth="lg"
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1.3fr 1fr" },
            gap: 4,
            alignItems: "center",
            py: { xs: 4, md: 8 },
          }}
        >
          <PageIntro
            eyebrow={t("home.eyebrow")}
            title={t("home.title")}
            body={t("home.body")}
          />
          <Card variant="outlined">
            <CardContent sx={{ p: { xs: 3, md: 4 } }}>
              <Stack spacing={2.5}>
                <Typography component="h2" variant="h5" fontWeight={800}>
                  {auth("title")}
                </Typography>
                <Typography color="text.secondary">
                  {auth("subtitle")}
                </Typography>
                <Button
                  component={Link}
                  href="/login"
                  variant="contained"
                  size="large"
                >
                  {auth("login")}
                </Button>
                <Button
                  component={Link}
                  href="/register"
                  variant="outlined"
                  size="large"
                >
                  {auth("register")}
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Container>
      </Box>
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Stack spacing={3}>
          <Typography component="h2" variant="h3" fontWeight={800}>
            {t("services.title")}
          </Typography>
          <ServicesGrid />
          <Button
            component={Link}
            href="/services"
            sx={{ alignSelf: "flex-start" }}
          >
            {t("nav.services")}
          </Button>
        </Stack>
      </Container>
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Stack spacing={2} maxWidth={760}>
          <Typography component="h2" variant="h3" fontWeight={800}>
            {t("about.title")}
          </Typography>
          <Typography color="text.secondary">{t("about.body")}</Typography>
          <Button
            component={Link}
            href="/about"
            sx={{ alignSelf: "flex-start" }}
          >
            {t("nav.about")}
          </Button>
        </Stack>
      </Container>
    </>
  );
}
