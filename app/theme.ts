"use client";

import { createTheme, responsiveFontSizes } from "@mui/material/styles";

// A warm, modern baseline theme with strong defaults for:
// - readability (responsive typography)
// - touch targets (buttons/inputs)
// - consistent surfaces (cards, app bars, drawers)
// - subtle, user-friendly motion

function makeTheme(dark: boolean) {
  const theme = createTheme({
    palette: dark
      ? {
          mode: "dark",
          primary: { main: "#bdb4ff" },
          secondary: { main: "#7ce5cd" },
          background: { default: "#101328", paper: "#1b203a" },
          text: { primary: "#f4f4ff", secondary: "#bcc5e1" },
        }
      : {
          mode: "light",
          primary: { main: "#5040bc" }, // violet
          secondary: { main: "#087569" },
          background: {
            default: "#f5f6fc",
            paper: "#FFFFFF",
          },
          text: {
            primary: "#171a39",
            secondary: "#475569",
          },
          divider: "rgba(15, 23, 42, 0.10)",
        },
    shape: { borderRadius: 16 },
    typography: {
      fontFamily:
        "Archivo, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
      h1: { fontWeight: 900, letterSpacing: -0.6 },
      h2: { fontWeight: 900, letterSpacing: -0.5 },
      h3: { fontWeight: 900, letterSpacing: -0.4 },
      h4: { fontWeight: 900, letterSpacing: -0.3 },
      h5: { fontWeight: 800, letterSpacing: -0.2 },
      h6: { fontWeight: 800, letterSpacing: -0.1 },
      body1: { fontSize: "1.0625rem", lineHeight: 1.6 },
      body2: { fontSize: "1rem", lineHeight: 1.55 },
      caption: { fontSize: "0.875rem", lineHeight: 1.5 },
      subtitle1: { fontWeight: 700 },
      button: { textTransform: "none", fontWeight: 800 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          "html, body": { minHeight: "100%" },
          body: {
            backgroundImage:
              "radial-gradient(1200px circle at 12% 8%, rgba(62,197,173,0.10), transparent 55%), radial-gradient(1100px circle at 90% 18%, rgba(80,64,188,0.10), transparent 60%)",
            backgroundAttachment: "fixed",
          },
          "*": { boxSizing: "border-box" },
          "::selection": { backgroundColor: "rgba(109, 40, 217, 0.22)" },
          a: { color: "inherit" },
        },
      },

      MuiTableCell: {
        styleOverrides: {
          head: {
            fontWeight: 700,
            color: "#302276",
            backgroundColor: "#efeffb",
          },
        },
      },
      MuiContainer: {
        defaultProps: { disableGutters: false },
        styleOverrides: {
          root: {
            // Better defaults for mobile padding
            paddingLeft: 16,
            paddingRight: 16,
            "@media (min-width:600px)": {
              paddingLeft: 24,
              paddingRight: 24,
            },
          },
        },
      },

      MuiAppBar: {
        defaultProps: { elevation: 0, color: "transparent" },
        styleOverrides: {
          root: {
            borderBottom: "1px solid rgba(15, 23, 42, 0.10)",
            backgroundColor: dark ? "#1b203a" : "rgba(255,255,255,0.72)",
            backdropFilter: "blur(10px)",
          },
        },
      },

      MuiToolbar: {
        styleOverrides: {
          root: {
            // Ensure accessible tap target on mobile
            minHeight: 56,
            "@media (min-width:600px)": { minHeight: 64 },
          },
        },
      },

      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
          outlined: {
            borderColor: "rgba(15, 23, 42, 0.10)",
          },
        },
      },

      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            border: "1px solid rgba(15, 23, 42, 0.10)",
            boxShadow:
              "0 10px 30px rgba(15, 23, 42, 0.06), 0 1px 0 rgba(15, 23, 42, 0.03)",
          },
        },
      },

      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: 14,
            paddingLeft: 16,
            paddingRight: 16,
            fontSize: "1rem",
            minHeight: 52,
            transition: "transform .12s ease, filter .12s ease",
          },
          contained: {
            boxShadow:
              "0 10px 22px rgba(109, 40, 217, 0.18), 0 1px 0 rgba(15, 23, 42, 0.06)",
          },
        },
      },

      MuiIconButton: {
        styleOverrides: {
          root: {
            borderRadius: 14,
            minWidth: 48,
            minHeight: 52,
          },
        },
      },

      MuiTextField: {
        defaultProps: {
          fullWidth: true,
          variant: "outlined",
        },
      },

      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 14,
            backgroundColor: dark ? "#1b203a" : "rgba(255,255,255,0.85)",
          },
          notchedOutline: {
            borderColor: "rgba(15, 23, 42, 0.16)",
          },
        },
      },

      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 14,
            margin: "2px 6px",
          },
        },
      },

      MuiTypography: {
        styleOverrides: { root: { overflowWrap: "anywhere" } },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            minHeight: 56,
            fontSize: "1rem",
            textTransform: "none",
            "@media (max-width:599.95px)": { minWidth: 0, padding: "12px 8px" },
          },
        },
      },
      MuiMenuItem: {
        styleOverrides: { root: { minHeight: 52, whiteSpace: "normal" } },
      },
      MuiTabs: {
        defaultProps: {
          variant: "scrollable",
          scrollButtons: "auto",
          allowScrollButtonsMobile: true,
        },
        styleOverrides: { root: { minWidth: 0, maxWidth: "100%" } },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            "@media (max-width:599.95px)": {
              margin: 16,
              maxWidth: "calc(100% - 32px)",
              width: "calc(100% - 32px)",
              maxHeight: "calc(100dvh - 32px)",
            },
          },
        },
      },
      MuiDialogActions: {
        styleOverrides: {
          root: {
            flexWrap: "wrap",
            gap: 8,
            padding: 16,
            "@media (max-width:599.95px)": {
              flexDirection: "column-reverse",
              alignItems: "stretch",
              "& > :not(style) ~ :not(style)": { marginLeft: 0 },
            },
          },
        },
      },
      MuiInputBase: {
        styleOverrides: {
          root: { minWidth: 0 },
          input: {
            minWidth: 0,
            "@media (max-width:599.95px)": { fontSize: 16 },
          },
        },
      },

      MuiDivider: {
        styleOverrides: {
          root: {
            borderColor: "rgba(15, 23, 42, 0.10)",
          },
        },
      },
    },
  });

  return responsiveFontSizes(theme, {
    // Keeps headings from feeling huge on phones.
    factor: 2.4,
  });
}
export const theme = makeTheme(false),
  darkTheme = makeTheme(true);
