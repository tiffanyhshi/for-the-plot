import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { verify } from "jsonwebtoken";
import { prisma } from "@/lib/db";
import { SessionRepository } from "@/lib/repositories";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
  username: string | null;
  color: string | null;
  image: string | null;
}

export async function getAuthenticatedUser(
  request: NextRequest,
): Promise<AuthenticatedUser | null> {
  try {
    // Try NextAuth session first (for web)
    const session = await getServerSession(authOptions);
    if (session?.user?.email) {
      return {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        username: session.user.username,
        color: session.user.color,
        image: session.user.image,
      };
    }

    // Try Capacitor session token (for mobile)
    const capacitorToken = request.cookies.get("capacitor-session-token")?.value;
    if (capacitorToken) {
      console.log("📱 Capacitor token found, verifying...");

      try {
        const tokenPreview = capacitorToken.substring(0, 20) + "...";

        // First, verify the JWT is valid (this checks signature and expiration)
        let decoded: { userId: string; email?: string; [key: string]: unknown };
        try {
          decoded = verify(capacitorToken, process.env.NEXTAUTH_SECRET!) as typeof decoded;
        } catch (jwtError) {
          console.error(
            "❌ JWT verification failed:",
            jwtError instanceof Error ? jwtError.message : jwtError,
          );
          // JWT is invalid or expired - user needs to re-authenticate
          return null;
        }

        if (!decoded.userId) {
          console.log("❌ JWT missing userId");
          return null;
        }

        // Now look up the session in database
        console.log(`🔍 Looking up session for user ${decoded.userId} with token: ${tokenPreview}`);
        const session = await SessionRepository.findBySessionToken(capacitorToken);

        // Handle session not found - JWT is valid but session was deleted
        if (!session) {
          console.log("⚠️ Session not found but JWT is valid - creating new session");
          // Create a new session for this valid JWT
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 30);

          try {
            await SessionRepository.createSession({
              userId: decoded.userId,
              sessionToken: capacitorToken,
              platform: "capacitor",
              deviceInfo: { recovered: true, recoveredAt: new Date().toISOString() },
              expiresAt,
            });
            console.log("✅ Session recovered successfully");
          } catch (createError) {
            // Session might already exist (race condition) - that's fine
            console.log(
              "⚠️ Could not create session (may already exist):",
              createError instanceof Error ? createError.message : createError,
            );
          }
        } else if (!session.isActive) {
          console.log(`⚠️ Session inactive but JWT valid - reactivating session ${session.id}`);
          // Reactivate the session since JWT is still valid
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 30);
          await prisma.userSession.update({
            where: { id: session.id },
            data: { isActive: true, expiresAt, lastAccessedAt: new Date() },
          });
        } else if (session.expiresAt && session.expiresAt < new Date()) {
          console.log(`⚠️ Session expired but JWT valid - extending session ${session.id}`);
          // Extend the expired session since JWT is still valid
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 30);
          await prisma.userSession.update({
            where: { id: session.id },
            data: { expiresAt, lastAccessedAt: new Date() },
          });
        } else {
          console.log(`✅ Session found and active (id: ${session.id}, userId: ${session.userId})`);
        }

        // Fetch full user data from database
        const user = await prisma.user.findUnique({
          where: { id: decoded.userId },
          select: {
            id: true,
            email: true,
            name: true,
            username: true,
            color: true,
            image: true,
          },
        });

        if (user) {
          console.log("✅ Capacitor user authenticated:", user.id);
          return user;
        } else {
          console.log("❌ User not found in database for userId:", decoded.userId);
        }
      } catch (error) {
        console.error("❌ Capacitor auth error:", error);
      }
    }

    // No valid authentication found - don't log, this is normal for public routes
    return null;
  } catch (error) {
    console.error("Authentication error:", error);
    return null;
  }
}

export async function requireAuth(
  request: NextRequest,
): Promise<{ user: AuthenticatedUser; error?: never } | { user?: never; error: Response }> {
  const user = await getAuthenticatedUser(request);

  if (!user) {
    return {
      error: new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    };
  }

  return { user };
}
