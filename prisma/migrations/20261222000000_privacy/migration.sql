-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "blockDays" INTEGER,
ADD COLUMN     "retentionDays" INTEGER;

-- CreateTable
CREATE TABLE "PrivacyRequest" (
    "id" TEXT NOT NULL,
    "sender" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "recipient" TEXT,
    "kind" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "response" TEXT,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "PrivacyRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlockedRecord" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "blockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "destroyAt" TIMESTAMP(3) NOT NULL,
    "hold" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "BlockedRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PrivacyRequest_sender_accountId_idx" ON "PrivacyRequest"("sender", "accountId");

-- CreateIndex
CREATE INDEX "PrivacyRequest_recipient_closedAt_dueAt_idx" ON "PrivacyRequest"("recipient", "closedAt", "dueAt");

-- CreateIndex
CREATE INDEX "BlockedRecord_destroyAt_idx" ON "BlockedRecord"("destroyAt");

