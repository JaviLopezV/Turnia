-- DropIndex
DROP INDEX "Reservation_slotId_email_key";

-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "cancelHours" INTEGER NOT NULL DEFAULT 24,
ADD COLUMN     "leadHours" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "maxActive" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "maxDaily" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "reminders" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "review" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reviewAfter" INTEGER NOT NULL DEFAULT 2,
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "terms" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Reservation" ADD COLUMN     "acceptedAt" TIMESTAMP(3),
ADD COLUMN     "cancelHours" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "conditions" TEXT,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "remindedAt" TIMESTAMP(3),
ADD COLUMN     "state" TEXT NOT NULL DEFAULT 'CONFIRMED';

-- CreateTable
CREATE TABLE "GuestAccess" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "codeHash" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires" TIMESTAMP(3) NOT NULL,
    "sessionHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GuestAccess_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuestBlock" (
    "businessId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GuestBlock_pkey" PRIMARY KEY ("businessId","email")
);

-- CreateTable
CREATE TABLE "AgendaEvent" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "reservationId" TEXT,
    "actor" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgendaEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GuestAccess_sessionHash_key" ON "GuestAccess"("sessionHash");

-- CreateIndex
CREATE INDEX "GuestAccess_email_createdAt_idx" ON "GuestAccess"("email", "createdAt");

-- CreateIndex
CREATE INDEX "GuestAccess_expires_idx" ON "GuestAccess"("expires");

-- CreateIndex
CREATE INDEX "AgendaEvent_businessId_createdAt_idx" ON "AgendaEvent"("businessId", "createdAt");

-- CreateIndex
CREATE INDEX "Reservation_slotId_state_idx" ON "Reservation"("slotId", "state");

-- CreateIndex
CREATE INDEX "Reservation_email_state_idx" ON "Reservation"("email", "state");

CREATE UNIQUE INDEX "active_reservation_email" ON "Reservation" ("slotId","email") WHERE "state" IN ('REQUESTED','CONFIRMED');
