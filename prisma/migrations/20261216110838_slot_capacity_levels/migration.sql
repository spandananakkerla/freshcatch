-- AlterTable
ALTER TABLE "DarkStore" ADD COLUMN     "slotCapacity" INTEGER;

-- AlterTable
ALTER TABLE "SlotTemplate" ALTER COLUMN "capacity" DROP NOT NULL,
ALTER COLUMN "capacity" DROP DEFAULT;

-- Existing slots had the old default copied in; let them inherit from the store and the global default instead.
UPDATE "SlotTemplate" SET "capacity" = NULL;
