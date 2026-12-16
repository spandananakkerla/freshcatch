-- CreateTable
CREATE TABLE "RecipeCache" (
    "id" SERIAL NOT NULL,
    "productCutId" INTEGER NOT NULL,
    "recipes" JSONB NOT NULL,
    "model" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecipeCache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecipeCache_productCutId_key" ON "RecipeCache"("productCutId");

-- AddForeignKey
ALTER TABLE "RecipeCache" ADD CONSTRAINT "RecipeCache_productCutId_fkey" FOREIGN KEY ("productCutId") REFERENCES "ProductCut"("id") ON DELETE CASCADE ON UPDATE CASCADE;
