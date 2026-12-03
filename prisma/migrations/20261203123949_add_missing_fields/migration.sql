/*
  Warnings:

  - Added the required column `description` to the `return_requests` table without a default value. This is not possible if the table is not empty.
  - Added the required column `phoneNumber` to the `return_requests` table without a default value. This is not possible if the table is not empty.
  - Added the required column `purchaseDate` to the `return_requests` table without a default value. This is not possible if the table is not empty.
  - Added the required column `purchasePrice` to the `return_requests` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "return_requests" ADD COLUMN     "adminNotes" VARCHAR(2000),
ADD COLUMN     "description" VARCHAR(2000) NOT NULL,
ADD COLUMN     "phoneNumber" TEXT NOT NULL,
ADD COLUMN     "purchaseDate" TEXT NOT NULL,
ADD COLUMN     "purchasePrice" INTEGER NOT NULL;
