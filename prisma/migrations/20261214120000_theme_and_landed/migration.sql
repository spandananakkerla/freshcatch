-- Store-level theme override (D-068) and batch landing info for the live board.
ALTER TABLE "DarkStore" ADD COLUMN "theme" TEXT;
ALTER TABLE "Batch" ADD COLUMN "landedAt" TIMESTAMP(3);
ALTER TABLE "Batch" ADD COLUMN "origin" TEXT;
