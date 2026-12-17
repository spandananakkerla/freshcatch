-- CreateTable
CREATE TABLE "CategorySetting" (
    "category" "Category" NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "blurb" TEXT,
    "imageId" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CategorySetting_pkey" PRIMARY KEY ("category")
);

-- AddForeignKey
ALTER TABLE "CategorySetting" ADD CONSTRAINT "CategorySetting_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "ProductImage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- The four categories start with the order they had on the home page and no chosen photo (a product photo is used until the admin picks one).
INSERT INTO "CategorySetting" ("category", "sortOrder", "updatedAt") VALUES ('CHICKEN', 1, CURRENT_TIMESTAMP), ('MUTTON', 2, CURRENT_TIMESTAMP), ('FISH', 3, CURRENT_TIMESTAMP), ('PRAWNS', 4, CURRENT_TIMESTAMP);
