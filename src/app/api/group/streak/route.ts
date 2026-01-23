import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { GroupRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";

export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth(request);

    if (error) {
      return error;
    }

    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get("groupId");

    if (!groupId) {
      return NextResponse.json({ error: "groupId parameter is required" }, { status: 400 });
    }

    // Check if user is a member of this group
    const isMember = await GroupRepository.findUserGroupMembership(user.id, groupId);

    if (!isMember) {
      return NextResponse.json({ error: "User is not a member of this group" }, { status: 403 });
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
    const log = createRequestLogger("/api/group/streak", "GET");
    log.error("Error fetching group streak", { error });
    return NextResponse.json({ error: "Failed to fetch group streak" }, { status: 500 });
  }
}
