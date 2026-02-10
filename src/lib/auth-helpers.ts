import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { verify } from "jsonwebtoken";
import { prisma } from "@/lib/db";
import { SessionRepository } from "@/lib/repositories";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.auth;

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
  username: string | null;
  color: string | null;
  image: string | null;
}

export type AuthResult =
  | { user: AuthenticatedUser; userNotFound?: never }
  | { user: null; userNotFound?: boolean };

export async function getAuthenticatedUser(request: NextRequest): Promise<AuthResult> {
  try {
    // Try NextAuth session first (for web)
    const session = await getServerSession(authOptions);
    if (session?.user?.email) {
      return {
        user: {
          id: session.user.id,
          email: session.user.email,
          name: session.user.name,
          username: session.user.username,
          color: session.user.color,
          image: session.user.image,
        },
      };
    }

    // Try Capacitor session token (for mobile)
    const capacitorToken = request.cookies.get("capacitor-session-token")?.value;
    const requestPath = request.nextUrl.pathname;

    if (capacitorToken) {
      log.debug("Capacitor token found, verifying");

      try {
        const tokenPreview = capacitorToken.substring(0, 20) + "...";

        // First, verify the JWT is valid (this checks signature and expiration)
        let decoded: { userId: string; email?: string; [key: string]: unknown };
        try {
          decoded = verify(capacitorToken, process.env.NEXTAUTH_SECRET!) as typeof decoded;
        } catch (jwtError) {
          const errorMsg = jwtError instanceof Error ? jwtError.message : String(jwtError);
          log.error("JWT verification failed", {
            path: requestPath,
            error: errorMsg,
            tokenPreview,
          });
          // JWT is invalid or expired - user needs to re-authenticate
          return { user: null };
        }

        if (!decoded.userId) {
          log.error("JWT missing userId", { path: requestPath, tokenPreview });
          return { user: null };
        }

        // Now look up the session in database
        log.debug("Looking up session", { userId: decoded.userId, tokenPreview });
        const dbSession = await SessionRepository.findBySessionToken(capacitorToken);

        // Handle session not found - JWT is valid but session was deleted
        if (!dbSession) {
          log.info("Session not found but JWT is valid - creating new session");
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
            log.info("Session recovered successfully");
          } catch (createError) {
            // Session might already exist (race condition) - that's fine
            log.warn("Could not create session (may already exist)", {
              error: createError instanceof Error ? createError.message : String(createError),
            });
          }
        } else if (!dbSession.isActive) {
          log.info("Session inactive but JWT valid - reactivating", { sessionId: dbSession.id });
          // Reactivate the session since JWT is still valid
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 30);
          await prisma.userSession.update({
            where: { id: dbSession.id },
            data: { isActive: true, expiresAt, lastAccessedAt: new Date() },
          });
        } else if (dbSession.expiresAt && dbSession.expiresAt < new Date()) {
          log.info("Session expired but JWT valid - extending", { sessionId: dbSession.id });
          // Extend the expired session since JWT is still valid
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 30);
          await prisma.userSession.update({
            where: { id: dbSession.id },
            data: { expiresAt, lastAccessedAt: new Date() },
          });
        } else {
          log.debug("Session found and active", {
            sessionId: dbSession.id,
            userId: dbSession.userId,
          });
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
          log.debug("Capacitor user authenticated", { userId: user.id });
          return { user };
        } else {
          // User has valid JWT but doesn't exist in database - this is a critical error
          log.error("User not found in database despite valid JWT", {
            path: requestPath,
            userId: decoded.userId,
          });
          return { user: null, userNotFound: true };
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        const errorStack = error instanceof Error ? error.stack : undefined;
        log.error("Capacitor auth error", {
          path: requestPath,
          error: errorMsg,
          stack: errorStack,
        });
      }
    }

    // No capacitor token - this is normal, user will see sign-in modal (not oops screen)
    return { user: null };
  } catch (error) {
    log.error("Authentication error", error instanceof Error ? error : { error: String(error) });
    return { user: null };
  }
}

export async function requireAuth(
  request: NextRequest,
): Promise<{ user: AuthenticatedUser; error?: never } | { user?: never; error: Response }> {
  const result = await getAuthenticatedUser(request);
  const requestPath = request.nextUrl.pathname;
  const hasCapacitorToken = !!request.cookies.get("capacitor-session-token")?.value;

  if (!result.user) {
    // CATCH-ALL: Log whenever we're returning 401 to someone with a token
    // This means they'll likely see the oops screen
    if (hasCapacitorToken) {
      log.error("OOPS_SCREEN: Returning 401 to user with token - will likely see error screen", {
        path: requestPath,
        reason: result.userNotFound ? "USER_NOT_FOUND" : "AUTH_FAILED",
        userNotFound: !!result.userNotFound,
        // Check the logs above this one for the specific error details
      });
    }

    // Check if user was not found in database - clear their session
    if (result.userNotFound) {
      const response = new Response(
        JSON.stringify({
          error: "Session invalid",
          code: "USER_NOT_FOUND",
          message: "Your session is no longer valid. Please sign in again.",
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );

      // Clear the capacitor session cookie
      response.headers.set(
        "Set-Cookie",
        "capacitor-session-token=; Path=/; Max-Age=0; HttpOnly; SameSite=None; Secure",
      );

      return { error: response };
    }

    return {
      error: new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    };
  }

  return { user: result.user };
}
