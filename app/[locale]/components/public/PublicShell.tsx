"use client";

import { platform } from "@/app/lib/platform";
import { useEffect, useState } from "react";
import {
  AppBar,
  Box,
  Button,
  Container,
  Drawer,
  IconButton,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import MenuRounded from "@mui/icons-material/MenuRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { showLegalFooter } from "@/app/stores/sharedStore";
import LocaleSwitcher from "../LocaleSwitcher";
import { publicNavigation } from "./navigation";

export default function PublicShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useTranslations("publicSite");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    showLegalFooter();
  }, [pathname]);
  const links = publicNavigation.map(({ path, label }) => (
    <Button
      key={path}
      component={Link}
      href={path}
      color="inherit"
      aria-current={pathname === path ? "page" : undefined}
      onClick={() => setOpen(false)}
      sx={{
        fontWeight: 700,
        bgcolor: pathname === path ? "action.selected" : undefined,
      }}
    >
      {t(`nav.${label}`)}
    </Button>
  ));
  return (
    <Box sx={{ minHeight: "80dvh", display: "flex", flexDirection: "column" }}>
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: "divider" }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: 72, gap: 2 }}>
            <Typography
              component={Link}
              href="/home"
              variant="h6"
              fontWeight={800}
              sx={{ color: "inherit", textDecoration: "none", mr: "auto" }}
            >
              {platform.name}
            </Typography>
            <Stack
              component="nav"
              aria-label={t("navigation")}
              direction="row"
              spacing={1}
              sx={{ display: { xs: "none", md: "flex" }, alignItems: "center" }}
            >
              {links}
              <LocaleSwitcher />
            </Stack>
            <IconButton
              aria-label={t("openMenu")}
              aria-expanded={open}
              aria-controls={open ? "public-navigation" : undefined}
              onClick={() => setOpen(true)}
              sx={{ display: { md: "none" } }}
            >
              <MenuRounded />
            </IconButton>
          </Toolbar>
        </Container>
      </AppBar>
      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
        <Stack
          component="nav"
          id="public-navigation"
          aria-label={t("navigation")}
          spacing={2}
          sx={{ width: 280, p: 3 }}
        >
          <IconButton
            aria-label={t("closeMenu")}
            onClick={() => setOpen(false)}
            sx={{ alignSelf: "flex-end" }}
          >
            <CloseRounded />
          </IconButton>
          {links}
          <LocaleSwitcher />
        </Stack>
      </Drawer>
      <Box component="main" sx={{ flex: 1 }}>
        {children}
      </Box>
    </Box>
  );
}
