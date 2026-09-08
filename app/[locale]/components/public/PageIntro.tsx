"use client";
import { Container, Stack, Typography } from "@mui/material";
export default function PageIntro({
  eyebrow,
  title,
  body,
}: {
  eyebrow: string;
  title: string;
  body: string;
}) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
      <Stack spacing={2} maxWidth={780}>
        <Typography variant="overline" color="primary.main" fontWeight={800}>
          {eyebrow}
        </Typography>
        <Typography
          component="h1"
          variant="h2"
          fontWeight={800}
          sx={{ fontSize: { xs: "2.5rem", md: "3.75rem" } }}
        >
          {title}
        </Typography>
        <Typography component="p" variant="h6" color="text.secondary">
          {body}
        </Typography>
      </Stack>
    </Container>
  );
}
