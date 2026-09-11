"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  IconButton,
  InputAdornment,
  TextField,
  type TextFieldProps,
} from "@mui/material";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";

export default function PasswordField({
  slotProps,
  disabled,
  ...props
}: Omit<TextFieldProps, "type">) {
  const t = useTranslations("common");
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      {...props}
      disabled={disabled}
      type={visible ? "text" : "password"}
      slotProps={{
        ...slotProps,
        input: (ownerState) => {
          const inputProps =
            typeof slotProps?.input === "function"
              ? slotProps.input(ownerState)
              : slotProps?.input;

          return {
            ...inputProps,
            endAdornment: (
              <>
                {inputProps?.endAdornment}
                <InputAdornment position="end">
                  <IconButton
                    type="button"
                    edge="end"
                    disabled={disabled}
                    aria-label={t(visible ? "hidePassword" : "showPassword")}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setVisible((previous) => !previous)}
                  >
                    {visible ? (
                      <VisibilityOffOutlinedIcon />
                    ) : (
                      <VisibilityOutlinedIcon />
                    )}
                  </IconButton>
                </InputAdornment>
              </>
            ),
          };
        },
      }}
    />
  );
}
