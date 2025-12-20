-- AlterTable
ALTER TABLE "BingoCell" ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "completionNote" VARCHAR(280);

-- CreateTable
CREATE TABLE "BingoCellImage" (
    "id" TEXT NOT NULL,
    "cellId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "alt" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'PROGRESS',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BingoCellImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BingoCellImage_cellId_idx" ON "BingoCellImage"("cellId");

-- CreateIndex
CREATE INDEX "BingoCellImage_createdAt_idx" ON "BingoCellImage"("createdAt");

-- CreateIndex
CREATE INDEX "BingoCell_completedAt_idx" ON "BingoCell"("completedAt");

-- AddForeignKey
ALTER TABLE "BingoCellImage" ADD CONSTRAINT "BingoCellImage_cellId_fkey" FOREIGN KEY ("cellId") REFERENCES "BingoCell"("id") ON DELETE CASCADE ON UPDATE CASCADE;
