/*
  Warnings:

  - You are about to drop the column `xNegativeEmoji` on the `DailyAlignmentAxes` table. All the data in the column will be lost.
  - You are about to drop the column `xPositiveEmoji` on the `DailyAlignmentAxes` table. All the data in the column will be lost.
  - You are about to drop the column `yNegativeEmoji` on the `DailyAlignmentAxes` table. All the data in the column will be lost.
  - You are about to drop the column `yPositiveEmoji` on the `DailyAlignmentAxes` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "DailyAlignmentAxes" DROP COLUMN "xNegativeEmoji",
DROP COLUMN "xPositiveEmoji",
DROP COLUMN "yNegativeEmoji",
DROP COLUMN "yPositiveEmoji";
