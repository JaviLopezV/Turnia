CREATE TABLE "BusinessCode" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL,
  "purpose" TEXT NOT NULL,
  "codeHash" TEXT,
  "payload" JSONB NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "BusinessCode_email_purpose_createdAt_idx" ON "BusinessCode" ("email", "purpose", "createdAt");
CREATE INDEX "BusinessCode_expires_idx" ON "BusinessCode" ("expires");
