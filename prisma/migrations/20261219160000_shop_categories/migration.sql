-- Categories become records an admin can add and edit (D-202). Nothing is lost: the four categories are copied with their photo,
-- order and description from CategorySetting, every product keeps its category, and only then are the old table and type removed.

-- CreateTable
CREATE TABLE "ShopCategory" (
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "hsn" TEXT NOT NULL DEFAULT '0000',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "blurb" TEXT,
    "imageId" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopCategory_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShopCategory_name_key" ON "ShopCategory"("name");

-- AddForeignKey
ALTER TABLE "ShopCategory" ADD CONSTRAINT "ShopCategory_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "ProductImage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- The four categories that came with the shop, with the photo, order and description the admin had chosen.
INSERT INTO "ShopCategory" ("key", "name", "hsn", "sortOrder", "blurb", "imageId", "updatedAt")
SELECT v."key", v."name", v."hsn", COALESCE(s."sortOrder", v."ord"), s."blurb", s."imageId", CURRENT_TIMESTAMP
FROM (VALUES ('CHICKEN', 'Chicken', '0207', 1), ('MUTTON', 'Mutton', '0204', 2), ('FISH', 'Fish', '0302', 3), ('PRAWNS', 'Prawns', '0306', 4)) AS v("key", "name", "hsn", "ord")
LEFT JOIN "CategorySetting" s ON s."category"::text = v."key";

-- Product.category: from the old type to text, then a link to the new table
ALTER TABLE "Product" ALTER COLUMN "category" TYPE TEXT USING "category"::text;
ALTER TABLE "Product" ADD CONSTRAINT "Product_category_fkey" FOREIGN KEY ("category") REFERENCES "ShopCategory"("key") ON DELETE RESTRICT ON UPDATE CASCADE;

-- The old table and type are no longer used
DROP TABLE "CategorySetting";
DROP TYPE "Category";
