-- Give every bingo card a year. All cards that exist today are 2026 boards,
-- including ones created in late December 2025. The default stays 2026 so that the
-- currently deployed code keeps working; newer code always sets the year itself.

ALTER TABLE "BingoCard" ADD COLUMN IF NOT EXISTS "year" INTEGER;

-- Only rows without a year are touched, so re-running this never moves a 2027 card back.
-- Auto-generated titles (e.g. "2025 Bingo") are renamed to match; custom titles are kept.
UPDATE "BingoCard"
SET "year" = 2026,
    "title" = CASE WHEN "title" ~ '^20[0-9]{2} Bingo$' THEN '2026 Bingo' ELSE "title" END
WHERE "year" IS NULL;

ALTER TABLE "BingoCard" ALTER COLUMN "year" SET NOT NULL;
ALTER TABLE "BingoCard" ALTER COLUMN "year" SET DEFAULT 2026;

CREATE INDEX IF NOT EXISTS "BingoCard_userId_year_idx" ON "BingoCard"("userId", "year");
