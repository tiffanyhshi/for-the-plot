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
        // First, check if session exists and is active in database
        const session = await SessionRepository.findBySessionToken(capacitorToken);

        if (!session || !session.isActive) {
          console.log("❌ Session not found or inactive in database");
          return null;
        }

        // Check if session is expired
        if (session.expiresAt && session.expiresAt < new Date()) {
          console.log("❌ Session expired");
          await SessionRepository.invalidateSession(capacitorToken);
          return null;
        }

        // Verify JWT token
        const decoded = verify(capacitorToken, process.env.NEXTAUTH_SECRET!) as {
          userId: string;
          [key: string]: unknown;
        };

        if (decoded.userId && decoded.userId === session.userId) {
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
            // Session is automatically updated with lastAccessedAt by findBySessionToken
            return user;
          }
        }
      } catch (jwtError) {
        console.error("❌ Invalid Capacitor token:", jwtError);
        // Invalidate the session if JWT is invalid
        if (capacitorToken) {
          try {
            await SessionRepository.invalidateSession(capacitorToken);
          } catch (invalidateError) {
            console.error("Failed to invalidate invalid session:", invalidateError);
          }
        }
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
