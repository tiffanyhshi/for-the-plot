-- CreateTable
CREATE TABLE "BingoCard" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '2026 Bingo',
    "slug" TEXT,
    "theme" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BingoCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BingoCell" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "index" INTEGER NOT NULL,
    "label" VARCHAR(24) NOT NULL DEFAULT '',
    "description" VARCHAR(280),
    "imageId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BingoCell_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BingoImage" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "alt" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BingoImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BingoCard_slug_key" ON "BingoCard"("slug");

-- CreateIndex
CREATE INDEX "BingoCard_userId_idx" ON "BingoCard"("userId");

-- CreateIndex
CREATE INDEX "BingoCard_createdAt_idx" ON "BingoCard"("createdAt");

-- CreateIndex
CREATE INDEX "BingoCell_cardId_idx" ON "BingoCell"("cardId");

-- CreateIndex
CREATE INDEX "BingoCell_imageId_idx" ON "BingoCell"("imageId");

-- CreateIndex
CREATE UNIQUE INDEX "BingoCell_cardId_index_key" ON "BingoCell"("cardId", "index");

-- CreateIndex
CREATE INDEX "BingoImage_createdAt_idx" ON "BingoImage"("createdAt");

-- AddForeignKey
ALTER TABLE "BingoCard" ADD CONSTRAINT "BingoCard_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BingoCell" ADD CONSTRAINT "BingoCell_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "BingoCard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BingoCell" ADD CONSTRAINT "BingoCell_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "BingoImage"("id") ON DELETE SET NULL ON UPDATE CASCADE;
