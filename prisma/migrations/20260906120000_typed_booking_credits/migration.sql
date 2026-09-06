CREATE TYPE "ClassType" AS ENUM ('COMUN', 'PRIVADA');
ALTER TABLE "User" ADD COLUMN "availablePrivateClasses" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "ClassSession" ALTER COLUMN "type" TYPE "ClassType"
USING (CASE WHEN lower(trim("type")) IN ('privada', 'privadas', 'private') THEN 'PRIVADA' ELSE 'COMUN' END)::"ClassType";
ALTER TABLE "ClassSession" ALTER COLUMN "type" SET DEFAULT 'COMUN';
-- Todas las reservas anteriores consumieron el saldo único, ahora común.
ALTER TABLE "Booking" ADD COLUMN "creditType" "ClassType" NOT NULL DEFAULT 'COMUN';
ALTER TABLE "User" ADD CONSTRAINT "User_common_balance_nonnegative" CHECK ("availableClasses" >= 0),
ADD CONSTRAINT "User_private_balance_nonnegative" CHECK ("availablePrivateClasses" >= 0);
