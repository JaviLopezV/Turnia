"use client";

import { Button, Container, Stack, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import {
  AppBar,
  BottomNavigation,
  BottomNavigationAction,
  Paper,
  Box,
  Toolbar,
  IconButton,
  Menu,
  MenuItem,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import HomeOutlined from "@mui/icons-material/HomeOutlined";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import EventAvailableOutlined from "@mui/icons-material/EventAvailableOutlined";
import PersonOutline from "@mui/icons-material/PersonOutline";
import MenuIcon from "@mui/icons-material/Menu";

import { Link, usePathname } from "@/i18n/navigation";
import LogoutButton from "../components/LogoutButton";
import LocaleSwitcher from "../components/LocaleSwitcher";
import InstallApp from "../components/InstallApp";
import { useTranslations } from "next-intl";
import { showLegalFooter } from "@/app/stores/sharedStore";

type PageStatus = "ACTIVE" | "UNDER_CONSTRUCTION" | "INACTIVE";

type Props = {
  children: React.ReactNode;
  pageStatuses: Record<string, PageStatus>;
};

export default function FoLayout({ children, pageStatuses }: Props) {
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const t = useTranslations("foLayout");
  const theme = useTheme();
  const pathname = usePathname();
  const mobileLinks = [
    { path: "/home", label: t("nav.home"), icon: <HomeOutlined /> },
    {
      path: "/classes",
      label: t("nav.classes"),
      icon: <CalendarMonthOutlined />,
    },
    {
      path: "/account/bookings",
      label: t("nav.bookings"),
      icon: <EventAvailableOutlined />,
    },
    {
      path: "/account/settings",
      label: t("nav.settings"),
      icon: <PersonOutline />,
    },
  ];
  React.useEffect(() => {
    showLegalFooter();
  }, []);

  const isInactive = (path: string) => pageStatuses?.[path] === "INACTIVE";

  const isDesktop = useMediaQuery(theme.breakpoints.up("lg"));

  const open = Boolean(anchorEl);

  const handleOpenMenu = (event: React.MouseEvent<HTMLElement>) =>
    setAnchorEl(event.currentTarget);
  const handleCloseMenu = () => setAnchorEl(null);

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <AppBar position="sticky">
        <Container maxWidth="lg">
          <Toolbar
            disableGutters
            sx={{
              minHeight: { xs: 56, sm: 64 },
              gap: { xs: 1, sm: 1.5 },
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "nowrap",
              py: { xs: 0.5, sm: 0 },
            }}
          >
            {/* Left: Brand */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                flex: 1,
                minWidth: 0,
              }}
            >
              {!isDesktop && (
                <>
                  <IconButton
                    color="inherit"
                    aria-label={t("nav.openMenuAria")}
                    aria-controls={open ? "fo-navigation" : undefined}
                    aria-expanded={open}
                    aria-haspopup="menu"
                    onClick={handleOpenMenu}
                    size="large"
                    sx={{ mr: 0.5 }}
                  >
                    <MenuIcon />
                  </IconButton>

                  <Menu
                    id="fo-navigation"
                    anchorEl={anchorEl}
                    open={open}
                    onClose={handleCloseMenu}
                    keepMounted
                    anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
                    transformOrigin={{ vertical: "top", horizontal: "left" }}
                  >
                    <MenuItem
                      component={Link as any}
                      href="/home"
                      onClick={handleCloseMenu}
                      disabled={isInactive("/home")}
                    >
                      {t("nav.home")}
                    </MenuItem>

                    <MenuItem
                      component={Link as any}
                      href="/classes"
                      onClick={handleCloseMenu}
                      disabled={isInactive("/classes")}
                    >
                      {t("nav.classes")}
                    </MenuItem>

                    <MenuItem
                      component={Link as any}
                      href="/account/bookings"
                      onClick={handleCloseMenu}
                      disabled={isInactive("/account/bookings")}
                    >
                      {t("nav.bookings")}
                    </MenuItem>

                    <MenuItem
                      component={Link as any}
                      href="/account/settings"
                      onClick={handleCloseMenu}
                      disabled={isInactive("/account/settings")}
                    >
                      {t("nav.settings")}
                    </MenuItem>

                    <MenuItem onClick={handleCloseMenu} sx={{ py: 0 }}>
                      <Box sx={{ width: "100%" }}>
                        <LogoutButton />
                      </Box>
                    </MenuItem>
                    <MenuItem component="div" disableRipple sx={{ py: 1 }}>
                      <LocaleSwitcher />
                    </MenuItem>
                  </Menu>
                </>
              )}

              <Typography
                variant="h6"
                noWrap
                component={Link as any}
                href="/home"
                sx={{
                  fontWeight: 800,
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  fontSize: { xs: "1rem", sm: "1.1rem" },
                  color: "inherit",
                  textDecoration: "none",
                  cursor: "pointer",
                  "&:hover": { opacity: 0.85 },
                }}
              >
                {t("brand")}
              </Typography>
            </Box>

            {/* Right: Actions */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: { xs: 1, sm: 1.5 },
              }}
            >
              {isDesktop && (
                <Stack direction="row" spacing={1} alignItems="center">
                  <Button
                    color="inherit"
                    component={Link as any}
                    href="/home"
                    sx={{ whiteSpace: "nowrap" }}
                    disabled={isInactive("/home")}
                  >
                    {t("nav.home")}
                  </Button>

                  <Button
                    color="inherit"
                    component={Link as any}
                    href="/classes"
                    sx={{ whiteSpace: "nowrap" }}
                    disabled={isInactive("/classes")}
                  >
                    {t("nav.classes")}
                  </Button>

                  <Button
                    color="inherit"
                    component={Link as any}
                    href="/account/bookings"
                    sx={{ whiteSpace: "nowrap" }}
                    disabled={isInactive("/account/bookings")}
                  >
                    {t("nav.bookings")}
                  </Button>

                  <Button
                    color="inherit"
                    component={Link as any}
                    href="/account/settings"
                    sx={{ whiteSpace: "nowrap" }}
                    disabled={isInactive("/account/settings")}
                  >
                    {t("nav.settings")}
                  </Button>

                  <LogoutButton />
                </Stack>
              )}

              {isDesktop && <LocaleSwitcher />}
              <InstallApp />
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      <Box component="main" id="main-content" tabIndex={-1} sx={{ flex: 1, width: "100%" }}>
        <Container
          maxWidth="lg"
          sx={{
            py: { xs: 2, sm: 3, md: 4 },
          }}
        >
          {children}
        </Container>
      </Box>
      <Paper
        component="nav"
        data-mobile-navigation
        aria-label={t("mobileNavigation")}
        square
        elevation={0}
        sx={{
          display: { xs: "block", lg: "none" },
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: theme.zIndex.appBar,
          borderTop: 1,
          borderColor: "divider",
          pb: "env(safe-area-inset-bottom)",
          boxShadow: "0 -4px 20px rgba(15,23,42,0.06)",
        }}
      >
        <BottomNavigation
          showLabels
          value={pathname}
          sx={{ height: "auto", minHeight: 80, alignItems: "stretch" }}
        >
          {mobileLinks.map(({ path, label, icon }) => (
            <BottomNavigationAction
              key={path}
              component={Link}
              href={path}
              value={path}
              label={label}
              icon={icon}
              disabled={isInactive(path)}
              aria-current={pathname === path ? "page" : undefined}
              sx={{
                minWidth: 0,
                maxWidth: "none",
                px: 0.5,
                py: 1.5,
                gap: 0.5,
                color: "text.secondary",
                "&.Mui-selected": { bgcolor: "rgba(109,40,217,0.08)" },
                "& .MuiBottomNavigationAction-label, & .MuiBottomNavigationAction-label.Mui-selected":
                  { fontSize: "0.875rem", fontWeight: 700 },
                "& svg": { fontSize: 28 },
              }}
            />
          ))}
        </BottomNavigation>
      </Paper>
    </Box>
  );
}
