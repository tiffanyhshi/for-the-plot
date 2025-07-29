import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GroupRepository } from "@/lib/repositories";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const resolvedParams = await params;
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      // Redirect to sign in with callback URL to auto-join after sign in
      const baseUrl = request.nextUrl.origin;
      const callbackUrl = `${baseUrl}/join/${resolvedParams.code}`;
      return NextResponse.redirect(
        `${baseUrl}/api/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`,
      );
    }

    // Try to join the group
    const group = await GroupRepository.findByCode(resolvedParams.code);

    if (!group) {
      // Redirect to dashboard with error
      return NextResponse.redirect(
        `${request.nextUrl.origin}/app?error=invalid-code`,
      );
    }

    // Check if user is already in the group
    const existingMembership = await GroupRepository.findUserGroupMembership(
      session.user.id,
      group.id,
    );

    if (!existingMembership) {
      // Join the user to the group
      await GroupRepository.joinUserToGroup(session.user.id, group.id);
    }

    // Redirect to dashboard with success
    return NextResponse.redirect(
      `${request.nextUrl.origin}/app?joined=${group.name}`,
    );
  } catch (error: unknown) {
    console.error("Error auto-joining group:", error);
    return NextResponse.redirect(
      `${request.nextUrl.origin}/app?error=join-failed`,
    );
  }
}
