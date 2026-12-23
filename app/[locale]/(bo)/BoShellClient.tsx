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
  const toggleDrawer = () => setMobileOpen(!mobileOpen);

  const DrawerContent = (
    <Box>
      <Toolbar />
      <Box sx={{ px: 1 }}>
        <Typography sx={{ px: 2, py: 1, fontWeight: 800 }}>
          {userName}
        </Typography>

        <Divider sx={{ mb: 1 }} />

        {isSuperadmin && (
          <List>
            <ListItemButton
              onClick={!isDesktop ? toggleDrawer : undefined}
              component={Link}
              href="/bo"
              selected={pathname === "/bo"}
              aria-current={pathname === "/bo" ? "page" : undefined}
            >
              <ListItemText primary={t("nav.businesses")} />
            </ListItemButton>
          </List>
        )}

        <List subheader={<ListSubheader disableSticky>{t("legacyPortal")}</ListSubheader>}>
          <ListItemButton
            onClick={!isDesktop ? toggleDrawer : undefined}
            component={Link}
            href="/bo/pages"
          >
            <ListItemText primary={t("nav.pages")} />
          </ListItemButton>

          <ListItemButton
            onClick={!isDesktop ? toggleDrawer : undefined}
            component={Link}
            href="/bo/classes"
          >
            <ListItemText primary={t("nav.classes")} />
          </ListItemButton>

          <ListItemButton
            onClick={!isDesktop ? toggleDrawer : undefined}
            component={Link}
            href="/bo/users"
          >
            <ListItemText primary={t("nav.users")} />
          </ListItemButton>

          <ListItemButton
            onClick={!isDesktop ? toggleDrawer : undefined}
            component={Link}
            href="/bo/account/settings"
          >
            <ListItemText primary={t("nav.settings")} />
          </ListItemButton>

        </List>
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
        onClose={toggleDrawer}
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
                onClick={toggleDrawer}
                aria-label={t("openMenuAria")}
                sx={{ mr: 1 }}
              >
                <MenuIcon />
              </IconButton>
            )}
            <Typography variant="h6" noWrap sx={{ fontWeight: 800, flex: 1, minWidth: 0, mr: 1 }}>
              {t("drawerTitle")}
            </Typography>
            <InstallApp />
          </Toolbar>
        </AppBar>

        <Box
          component="main"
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
