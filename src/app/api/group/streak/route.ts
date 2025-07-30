import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GroupRepository } from "@/lib/repositories";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get("groupId");

    if (!groupId) {
      return NextResponse.json(
        { error: "groupId parameter is required" },
        { status: 400 },
      );
    }

    // Check if user is a member of this group
    const isMember = await GroupRepository.findUserGroupMembership(
      session.user.id,
      groupId,
    );

    if (!isMember) {
      return NextResponse.json(
        { error: "User is not a member of this group" },
        { status: 403 },
      );
    }

    // Get group with streak data
    const groupWithStreaks = await GroupRepository.getGroupWithStreaks(groupId);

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
