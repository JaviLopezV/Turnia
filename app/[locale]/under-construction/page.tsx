import { Container, Typography } from "@jlopvil/mui-kit";
import { Box } from "@mui/material";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import FoLayout from "../(fo)/FoShellClient";

type PageStatus = "ACTIVE" | "UNDER_CONSTRUCTION" | "INACTIVE";

export default async function UnderConstructionPage() {
  const t = await getTranslations("underConstruction");
  const pageStatuses: Record<string, PageStatus> = {};

  return (
    <FoLayout pageStatuses={pageStatuses}>
      <Container maxWidth="sm" sx={{ textAlign: "center", pt: 14 }}>
        <Box mb={4} display="flex" justifyContent="center">
          <Image
            src="/under-construction.png"
            alt={t("title")}
            width={700}
            height={400}
            sizes="(max-width: 600px) 300px,
         (max-width: 900px) 400px,
         (max-width: 1200px) 500px,
         700px"
            style={{
              maxWidth: "100%",
              height: "auto",
              borderRadius: 12,
            }}
            priority
          />
        </Box>

        <Typography variant="h3" fontWeight={900} gutterBottom>
          {t("title")}
        </Typography>

        <Typography color="text.secondary" sx={{ mb: 4 }}>
          {t("subtitle")}
        </Typography>
      </Container>
    </FoLayout>
  );
}
