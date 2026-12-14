-- Orders placed for tomorrow reserve stock when that day's stock arrives (D-075).
ALTER TABLE "Order" ADD COLUMN "stockPending" BOOLEAN NOT NULL DEFAULT false;
