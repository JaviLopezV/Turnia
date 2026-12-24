"use client";

import { Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import {
  AppBar,
  Box,
  Drawer,
  Toolbar,
  List,
  ListSubheader,
  Stack,
  ListItemButton,
  ListItemText,
  IconButton,
  Divider,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import { Link, usePathname } from "@/i18n/navigation";

import LogoutButton from "../components/LogoutButton";
import LocaleSwitcher from "../components/LocaleSwitcher";
import InstallApp from "../components/InstallApp";
import { useTranslations } from "next-intl";
import { showLegalFooter } from "@/app/stores/sharedStore";

const drawerWidth = 260;
const links = [
  { href: "/bo/pages", label: "nav.pages" },
  { href: "/bo/classes", label: "nav.classes" },
  { href: "/bo/users", label: "nav.users" },
  { href: "/bo/account/settings", label: "nav.settings" },
] as const;

export default function BoShellClient({
  children,
  userName,
  isSuperadmin,
}: {
  children: React.ReactNode;
  userName?: string | null;
  isSuperadmin: boolean;
}) {
  const t = useTranslations("boLayout");
  const pathname = usePathname();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const [mobileOpen, setMobileOpen] = React.useState(false);
  React.useEffect(() => {
    showLegalFooter();
  }, []);
  const closeDrawer = () => setMobileOpen(false);

  const DrawerContent = (
    <Box>
      <Toolbar />
      <Box sx={{ px: 1 }}>
        <Typography sx={{ px: 2, py: 1, fontWeight: 800 }}>
          {userName}
        </Typography>

        <Divider sx={{ mb: 1 }} />

        <Box
          component="nav"
          id="backoffice-navigation"
          aria-label={t("drawerTitle")}
        >
          {isSuperadmin && (
            <List>
              <ListItemButton
                onClick={closeDrawer}
                component={Link}
                href="/bo"
                selected={
                  pathname === "/bo" || pathname.startsWith("/bo/negocios/")
                }
                aria-current={pathname === "/bo" ? "page" : undefined}
              >
                <ListItemText primary={t("nav.businesses")} />
              </ListItemButton>
            </List>
          )}
          <List
            subheader={
              <ListSubheader disableSticky>{t("legacyPortal")}</ListSubheader>
            }
          >
            {links.map(({ href, label }) => (
              <ListItemButton
                key={href}
                onClick={closeDrawer}
                component={Link}
                href={href}
                selected={pathname === href || pathname.startsWith(href + "/")}
                aria-current={pathname === href ? "page" : undefined}
              >
                <ListItemText primary={t(label)} />
              </ListItemButton>
            ))}
          </List>
        </Box>
        <Stack spacing={1} alignItems="start" sx={{ px: 2, py: 1 }}>
          <LogoutButton />
          <LocaleSwitcher />
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ minHeight: "100dvh", display: "flex" }}>
      {/* Sidebar */}
      <Drawer
        variant={isDesktop ? "permanent" : "temporary"}
        open={isDesktop || mobileOpen}
        onClose={closeDrawer}
        ModalProps={{ keepMounted: true }}
        sx={{
          width: { xs: 0, md: drawerWidth },
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: {
            width: drawerWidth,
            maxWidth: "85vw",
            boxSizing: "border-box",
            borderRight: "1px solid rgba(15, 23, 42, 0.10)",
            backgroundColor: "rgba(255,255,255,0.85)",
            backdropFilter: "blur(10px)",
          },
        }}
      >
        {DrawerContent}
      </Drawer>

      {/* Main */}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <AppBar position="sticky" elevation={0}>
          <Toolbar>
            {!isDesktop && (
              <IconButton
                color="inherit"
                edge="start"
                onClick={() => setMobileOpen((open) => !open)}
                aria-expanded={mobileOpen}
                aria-controls="backoffice-navigation"
                aria-label={t("openMenuAria")}
                sx={{ mr: 1 }}
              >
                <MenuIcon />
              </IconButton>
            )}
            <Typography
              variant="h6"
              noWrap
              sx={{ fontWeight: 800, flex: 1, minWidth: 0, mr: 1 }}
            >
              {t("drawerTitle")}
            </Typography>
            <InstallApp />
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          sx={{
            p: { xs: 2, sm: 3, md: 4 },
            maxWidth: 1400,
            mx: "auto",
            width: "100%",
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}
