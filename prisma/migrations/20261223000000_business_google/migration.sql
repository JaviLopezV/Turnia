ALTER TABLE "Business" ADD COLUMN "googleId" TEXT;
CREATE UNIQUE INDEX "Business_googleId_key" ON "Business"("googleId");
