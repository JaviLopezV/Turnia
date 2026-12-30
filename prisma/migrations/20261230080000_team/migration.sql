-- CreateEnum
CREATE TYPE "TeamRole" AS ENUM ('MANAGER', 'EMPLOYEE');

-- AlterTable
ALTER TABLE "Slot" ADD COLUMN     "memberId" TEXT;

-- CreateTable
CREATE TABLE "TeamMember" (
    "serviceIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "customerId" TEXT,
    "role" "TeamRole" NOT NULL,
    "permissions" TEXT[],
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TeamMember_businessId_email_key" ON "TeamMember"("businessId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "TeamMember_businessId_id_key" ON "TeamMember"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "TeamMember_businessId_customerId_key" ON "TeamMember"("businessId", "customerId");

-- AddForeignKey
ALTER TABLE "Slot" ADD CONSTRAINT "Slot_businessId_memberId_fkey" FOREIGN KEY ("businessId", "memberId") REFERENCES "TeamMember"("businessId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
