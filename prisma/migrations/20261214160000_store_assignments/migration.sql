-- Admin access per store (D-061) and a refunded payment state for cancelled paid orders.
ALTER TYPE "PaymentStatus" ADD VALUE 'REFUNDED';

CREATE TABLE "StoreAssignment" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "darkStoreId" INTEGER NOT NULL,
    CONSTRAINT "StoreAssignment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "StoreAssignment_userId_darkStoreId_key" ON "StoreAssignment"("userId", "darkStoreId");
ALTER TABLE "StoreAssignment" ADD CONSTRAINT "StoreAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoreAssignment" ADD CONSTRAINT "StoreAssignment_darkStoreId_fkey" FOREIGN KEY ("darkStoreId") REFERENCES "DarkStore"("id") ON DELETE CASCADE ON UPDATE CASCADE;
