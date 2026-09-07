"use client";

import { Button, Container, Stack, Typography } from "@jlopvil/mui-kit";
import * as React from "react";
import {
  AppBar,
  Box,
  Toolbar,
  IconButton,
  Menu,
  MenuItem,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";

import { Link } from "@/i18n/navigation";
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

      <Box component="main" sx={{ flex: 1, width: "100%" }}>
        <Container
          maxWidth="lg"
          sx={{
            py: { xs: 2, sm: 3, md: 4 },
          }}
        >
          {children}
        </Container>
      </Box>
    </Box>
  );
}
