import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth-helpers";
import { GroupRepository } from "@/lib/repositories";
import { createRequestLogger } from "@/lib/services/logger.service";

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const baseUrl = process.env.NEXTAUTH_URL || request.nextUrl.origin;

  try {
    const resolvedParams = await params;
    const authResult = await getAuthenticatedUser(request);

    if (!authResult.user) {
      // Redirect to join page which will show sign-in modal and handle auto-join after sign in
      return NextResponse.redirect(`${baseUrl}/join/${resolvedParams.code}?requiresAuth=true`);
    }

    const user = authResult.user;

    // Try to join the group
    const group = await GroupRepository.findByCode(resolvedParams.code);

    if (!group) {
      // Redirect to dashboard with error
      return NextResponse.redirect(`${baseUrl}?error=invalid-code`);
    }

    // Check if user is already in the group
    const existingMembership = await GroupRepository.findUserGroupMembership(user.id, group.id);

    if (!existingMembership) {
      // Join the user to the group
      await GroupRepository.joinUserToGroup(user.id, group.id);
    }

    // Redirect to dashboard with success
    return NextResponse.redirect(`${baseUrl}?joined=${group.name}`);
  } catch (error: unknown) {
    const log = createRequestLogger("/api/group/join/[code]", "GET");
    log.error("Error auto-joining group", { error });
    return NextResponse.redirect(`${baseUrl}?error=join-failed`);
  }
}
