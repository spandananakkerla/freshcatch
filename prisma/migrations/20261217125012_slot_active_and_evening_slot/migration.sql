-- AlterTable
ALTER TABLE "SlotTemplate" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true;

-- The new evening slot (6 to 8 PM) for every existing store (it fits inside the stores' 7 AM to 9 PM opening hours).
INSERT INTO "SlotTemplate" ("darkStoreId", "startTime", "endTime", "cutoffMinutes", "capacity", "active")
SELECT "id", '18:00', '20:00', 120, NULL, true FROM "DarkStore"
ON CONFLICT ("darkStoreId", "startTime") DO NOTHING;
