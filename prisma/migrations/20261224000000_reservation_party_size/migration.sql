ALTER TABLE "Reservation"
  ADD COLUMN "partySize" INTEGER NOT NULL DEFAULT 1,
  ADD CONSTRAINT "Reservation_partySize_positive" CHECK ("partySize" > 0);
