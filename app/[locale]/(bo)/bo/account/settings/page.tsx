import ChangePasswordCard from "@/app/[locale]/components/ChangePasswordCard";

import { Box, Container, Stack } from "@mui/material";
import DeleteAccountCard from "@/app/[locale]/components/DeleteAccountCard";

export default function Page() {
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
