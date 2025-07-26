-- CreateTable
CREATE TABLE "DailyAlignmentAxes" (
    "date" DATE NOT NULL,
    "xNegativeLabel" TEXT NOT NULL,
    "xNegativeEmoji" TEXT NOT NULL,
    "xPositiveLabel" TEXT NOT NULL,
    "xPositiveEmoji" TEXT NOT NULL,
    "yNegativeLabel" TEXT NOT NULL,
    "yNegativeEmoji" TEXT NOT NULL,
    "yPositiveLabel" TEXT NOT NULL,
    "yPositiveEmoji" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyAlignmentAxes_pkey" PRIMARY KEY ("date")
);

-- AddForeignKey
ALTER TABLE "AlignmentSubmission" ADD CONSTRAINT "AlignmentSubmission_date_fkey" FOREIGN KEY ("date") REFERENCES "DailyAlignmentAxes"("date") ON DELETE RESTRICT ON UPDATE CASCADE;
