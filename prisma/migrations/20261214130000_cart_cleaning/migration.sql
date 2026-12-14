-- Fish cleaning add-on (D-065). One cart line per cut, pack size and cleaning choice.
ALTER TABLE "CartItem" ADD COLUMN "cleaning" BOOLEAN NOT NULL DEFAULT false;
DROP INDEX "CartItem_cartId_productCutId_netG_cutNote_key";
CREATE UNIQUE INDEX "CartItem_cartId_productCutId_netG_cleaning_key" ON "CartItem"("cartId", "productCutId", "netG", "cleaning");
ALTER TABLE "OrderItem" ADD COLUMN "cleaningFeePaise" INTEGER NOT NULL DEFAULT 0;
