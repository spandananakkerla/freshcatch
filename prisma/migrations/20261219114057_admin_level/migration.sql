-- CreateEnum
CREATE TYPE "AdminLevel" AS ENUM ('HEAD', 'STORE');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "adminLevel" "AdminLevel" NOT NULL DEFAULT 'HEAD';
