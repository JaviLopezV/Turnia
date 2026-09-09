import ChangePasswordCard from "@/app/[locale]/components/ChangePasswordCard";

import { Box, Container, Stack } from "@mui/material";
import DeleteAccountCard from "@/app/[locale]/components/DeleteAccountCard";
import { enforceFoPageStatus } from "@/app/lib/pages";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Page({ params }: Props) {
  const { locale } = await params;
  await enforceFoPageStatus({ locale, path: "/account/settings" });
  return (
    <Box sx={{ minHeight: "70vh", display: "flex", alignItems: "center" }}>
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <ChangePasswordCard />
          <DeleteAccountCard />
        </Stack>
      </Container>
    </Box>
  );
}
