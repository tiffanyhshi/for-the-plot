import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GroupRepository } from "@/lib/repositories";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user's group
    const userGroup = await GroupRepository.findByUserIdWithMembers(
      session.user.id,
    );

    if (!userGroup) {
      return NextResponse.json({
        group: null,
        streak: null,
      });
    }

    // Get group with streak data
    const groupWithStreaks = await GroupRepository.getGroupWithStreaks(
      userGroup.id,
    );

    if (!groupWithStreaks) {
      return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    return NextResponse.json({
      group: {
        id: groupWithStreaks.id,
        name: groupWithStreaks.name,
        code: groupWithStreaks.code,
        currentStreak: groupWithStreaks.currentStreak,
        longestStreak: groupWithStreaks.longestStreak,
        lastStreakDate: groupWithStreaks.lastStreakDate,
        memberCount: groupWithStreaks.members.length,
      },
      streakDays: groupWithStreaks.streakDays.map((day) => ({
        date: day.date,
        totalMembers: day.totalMembers,
        submittedMembers: day.submittedMembers,
        achievedStreak: day.achievedStreak,
        percentage: Math.round((day.submittedMembers / day.totalMembers) * 100),
      })),
    });
  } catch (error) {
    console.error("Error fetching group streak:", error);
    return NextResponse.json(
      { error: "Failed to fetch group streak" },
      { status: 500 },
    );
  }
}
