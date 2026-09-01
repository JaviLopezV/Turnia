import { Container } from "@jlopvil/mui-kit";
import { Box } from "@mui/material";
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
      <Container maxWidth="sm">
        <DeleteAccountCard />
      </Container>
    </Box>
  );
}
