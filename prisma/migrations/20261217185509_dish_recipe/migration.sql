-- CreateTable
CREATE TABLE "DishRecipe" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "productSlug" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "ingredients" JSONB NOT NULL,
    "steps" JSONB NOT NULL,
    "aliases" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DishRecipe_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DishRecipe_key_key" ON "DishRecipe"("key");

-- CreateIndex
CREATE INDEX "DishRecipe_category_idx" ON "DishRecipe"("category");
