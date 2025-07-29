-- AlterTable
ALTER TABLE "FriendGroup" ADD COLUMN     "currentStreak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastStreakDate" DATE,
ADD COLUMN     "longestStreak" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "GroupStreakDay" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "totalMembers" INTEGER NOT NULL,
    "submittedMembers" INTEGER NOT NULL,
    "achievedStreak" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GroupStreakDay_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GroupStreakDay_groupId_date_key" ON "GroupStreakDay"("groupId", "date");

-- AddForeignKey
ALTER TABLE "GroupStreakDay" ADD CONSTRAINT "GroupStreakDay_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "FriendGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
