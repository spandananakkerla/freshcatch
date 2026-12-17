-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "usualLandingTime" TEXT;

-- Each seeded product starts with its usual landing time (the admin can change it in the product form).
UPDATE "Product" SET "usualLandingTime" = '05:40' WHERE "slug" = 'seer-fish';
UPDATE "Product" SET "usualLandingTime" = '06:10' WHERE "slug" = 'rohu-fish';
UPDATE "Product" SET "usualLandingTime" = '06:15' WHERE "slug" = 'catla-fish';
UPDATE "Product" SET "usualLandingTime" = '05:30' WHERE "slug" = 'pomfret-fish';
UPDATE "Product" SET "usualLandingTime" = '06:00' WHERE "slug" = 'basa-fish';
UPDATE "Product" SET "usualLandingTime" = '05:55' WHERE "slug" = 'tiger-prawns';
UPDATE "Product" SET "usualLandingTime" = '05:55' WHERE "slug" = 'small-prawns';
UPDATE "Product" SET "usualLandingTime" = '07:00' WHERE "slug" = 'broiler-chicken';
UPDATE "Product" SET "usualLandingTime" = '07:00' WHERE "slug" = 'country-chicken';
UPDATE "Product" SET "usualLandingTime" = '07:00' WHERE "slug" = 'chicken-breast';
UPDATE "Product" SET "usualLandingTime" = '07:00' WHERE "slug" = 'chicken-drumsticks';
UPDATE "Product" SET "usualLandingTime" = '05:45' WHERE "slug" = 'hilsa-fish';
UPDATE "Product" SET "usualLandingTime" = '05:35' WHERE "slug" = 'mackerel-fish';
UPDATE "Product" SET "usualLandingTime" = '05:35' WHERE "slug" = 'sardine-fish';
UPDATE "Product" SET "usualLandingTime" = '05:40' WHERE "slug" = 'rawas-fish';
UPDATE "Product" SET "usualLandingTime" = '05:50' WHERE "slug" = 'bhetki-fish';
UPDATE "Product" SET "usualLandingTime" = '07:00' WHERE "slug" = 'chicken-wings';
UPDATE "Product" SET "usualLandingTime" = '07:00' WHERE "slug" = 'chicken-thigh';
UPDATE "Product" SET "usualLandingTime" = '07:00' WHERE "slug" = 'chicken-keema';
UPDATE "Product" SET "usualLandingTime" = '06:30' WHERE "slug" = 'mutton-chops';
UPDATE "Product" SET "usualLandingTime" = '06:30' WHERE "slug" = 'mutton-keema';
UPDATE "Product" SET "usualLandingTime" = '06:30' WHERE "slug" = 'goat-mutton';
UPDATE "Product" SET "usualLandingTime" = '06:30' WHERE "slug" = 'mutton-leg';
