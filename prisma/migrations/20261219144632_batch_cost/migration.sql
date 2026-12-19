-- AlterTable
ALTER TABLE "Batch" ADD COLUMN     "costEstimated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "costPerKgPaise" INTEGER;
