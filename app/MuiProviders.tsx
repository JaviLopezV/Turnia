"use client";

import * as React from "react";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { ThemeProvider, CssBaseline } from "@mui/material";
import { theme, darkTheme } from "./theme";
import { Appearance, useAppearance } from "./appearance";

export default function MuiProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  const appearance = useAppearance();
  return (
    <AppRouterCacheProvider options={{ key: "mui" }}>
      <Appearance.Provider value={appearance}>
        <ThemeProvider theme={appearance.isDark ? darkTheme : theme}>
          <CssBaseline />
          {children}
        </ThemeProvider>
      </Appearance.Provider>
    </AppRouterCacheProvider>
  );
}
