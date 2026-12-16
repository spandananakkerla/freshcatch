-- AlterTable
ALTER TABLE "DarkStore" ADD COLUMN     "gstin" TEXT;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "gstFeesPercent" INTEGER NOT NULL DEFAULT 18,
ADD COLUMN     "gstItemsPercent" INTEGER NOT NULL DEFAULT 0;
