CREATE TABLE "LegalAcceptance" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "version" TEXT NOT NULL,
  "locale" TEXT NOT NULL,
  "signer" TEXT NOT NULL,
  "snapshot" JSONB NOT NULL,
  "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "LegalAcceptance_businessId_version_key" ON "LegalAcceptance"("businessId","version");
