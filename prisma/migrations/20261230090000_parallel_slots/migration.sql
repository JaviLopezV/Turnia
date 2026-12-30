BEGIN;
ALTER TABLE "Business" ADD COLUMN "showProfessionals" BOOLEAN NOT NULL DEFAULT false;
CREATE UNIQUE INDEX "Slot_businessId_memberId_start_key" ON "Slot" ("businessId","memberId","start");
CREATE UNIQUE INDEX "Slot_unassigned_start_key" ON "Slot" ("businessId","start") WHERE "memberId" IS NULL;
CREATE INDEX "Slot_businessId_start_idx" ON "Slot" ("businessId","start");
DROP INDEX "Slot_businessId_start_key";
COMMIT;
