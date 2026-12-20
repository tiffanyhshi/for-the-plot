-- Add year column to BingoCard with 2027 as the new default,
-- while preserving existing 2026 (and earlier) boards cleanly.

ALTER TABLE "BingoCard" ADD COLUMN IF NOT EXISTS "year" INTEGER;

UPDATE "BingoCard"
SET "year" = COALESCE(
  NULLIF(substring("title" from '(20[0-9]{2})'), '')::INTEGER,
  CASE
    WHEN EXTRACT(YEAR FROM "createdAt") <= 2026 THEN 2026
    ELSE EXTRACT(YEAR FROM "createdAt")::INTEGER
  END
)
WHERE "year" IS NULL;

ALTER TABLE "BingoCard" ALTER COLUMN "year" SET NOT NULL;
ALTER TABLE "BingoCard" ALTER COLUMN "year" SET DEFAULT 2027;
ALTER TABLE "BingoCard" ALTER COLUMN "title" SET DEFAULT '2027 Bingo';

CREATE INDEX IF NOT EXISTS "BingoCard_userId_year_idx" ON "BingoCard"("userId", "year");
