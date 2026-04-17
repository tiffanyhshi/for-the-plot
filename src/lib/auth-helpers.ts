import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { verify, sign } from "jsonwebtoken";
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
  | { user: AuthenticatedUser; newToken?: string; userNotFound?: never }
  | { user: null; newToken?: never; userNotFound?: boolean };

/**
 * Get the authenticated user from the request.
 * Supports both NextAuth sessions (web) and Capacitor JWT tokens (mobile).
 * Automatically refreshes expired tokens if the signature is valid.
 */
export async function getAuthenticatedUser(request: NextRequest): Promise<AuthResult> {
  const requestPath = request.nextUrl.pathname;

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
    // Check both cookie and header - header is fallback for iOS WebView cookie issues
    const capacitorTokenFromCookie = request.cookies.get("capacitor-session-token")?.value;
    const capacitorTokenFromHeader = request.headers.get("X-Capacitor-Session-Token");
    const capacitorToken = capacitorTokenFromCookie || capacitorTokenFromHeader;

    if (!capacitorToken) {
      return { user: null };
    }

    try {
      // Verify the JWT - allow expired tokens (we'll refresh them)
      let decoded: {
        userId: string;
        email?: string;
        name?: string;
        color?: string;
        exp?: number;
        [key: string]: unknown;
      };
      let needsTokenRefresh = false;

      try {
        decoded = verify(capacitorToken, process.env.NEXTAUTH_SECRET!) as typeof decoded;
      } catch (jwtError) {
        const errorMsg = jwtError instanceof Error ? jwtError.message : String(jwtError);
        const isExpired = errorMsg.includes("expired");

        if (isExpired) {
          // Token expired - verify signature only, we'll auto-refresh
          try {
            decoded = verify(capacitorToken, process.env.NEXTAUTH_SECRET!, {
              ignoreExpiration: true,
            }) as typeof decoded;
            needsTokenRefresh = true;
            log.info("AUTH: Expired token accepted, will refresh", {
              userId: decoded.userId,
              path: requestPath,
            });
          } catch {
            // Signature invalid - can't refresh
            log.error("AUTH: Invalid token signature", { path: requestPath });
            return { user: null, userNotFound: true };
          }
        } else {
          // Other JWT error (invalid signature, malformed, etc.)
          log.error("AUTH: JWT verification failed", { path: requestPath, error: errorMsg });
          return { user: null, userNotFound: true };
        }
      }

      if (!decoded.userId) {
        log.error("AUTH: JWT missing userId", { path: requestPath });
        return { user: null };
      }

      // Ensure session exists in database
      await ensureSessionExists(decoded.userId, capacitorToken);

      // Fetch user from database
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

      if (!user) {
        log.error("AUTH: User not found in database", {
          path: requestPath,
          userId: decoded.userId,
        });
        return { user: null, userNotFound: true };
      }

      // Generate new token if needed
      let newToken: string | undefined;
      if (needsTokenRefresh) {
        newToken = sign(
          {
            userId: user.id,
            email: user.email,
            name: user.name,
            color: user.color,
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60, // 30 days
          },
          process.env.NEXTAUTH_SECRET!,
        );

        // Update session in database with new token
        try {
          const existingSession = await SessionRepository.findBySessionToken(capacitorToken);
          if (existingSession) {
            await prisma.userSession.update({
              where: { id: existingSession.id },
              data: {
                sessionToken: newToken,
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                lastAccessedAt: new Date(),
              },
            });
          }
        } catch (updateError) {
          log.warn("AUTH: Could not update session with new token", {
            error: updateError instanceof Error ? updateError.message : String(updateError),
          });
        }

        log.info("AUTH: Token refreshed", { userId: user.id, path: requestPath });
      }

      return { user, newToken };
    } catch (error) {
      log.error("AUTH: Capacitor auth error", {
        path: requestPath,
        error: error instanceof Error ? error.message : String(error),
      });
      return { user: null };
    }
  } catch (error) {
    log.error("AUTH: Top-level error", {
      path: requestPath,
      error: error instanceof Error ? error.message : String(error),
    });
    return { user: null };
  }
}

/**
 * Ensure a session exists in the database for the given user and token.
 * Creates or reactivates the session as needed.
 */
async function ensureSessionExists(userId: string, sessionToken: string): Promise<void> {
  const dbSession = await SessionRepository.findBySessionToken(sessionToken);

  if (!dbSession) {
    // Session not found - create it
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    try {
      await SessionRepository.createSession({
        userId,
        sessionToken,
        platform: "capacitor",
        deviceInfo: { recovered: true, recoveredAt: new Date().toISOString() },
        expiresAt,
      });
    } catch {
      // Ignore - might be a race condition
    }
  } else if (!dbSession.isActive || (dbSession.expiresAt && dbSession.expiresAt < new Date())) {
    // Session inactive or expired - reactivate/extend
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    await prisma.userSession.update({
      where: { id: dbSession.id },
      data: { isActive: true, expiresAt, lastAccessedAt: new Date() },
    });
  }
}

/**
 * Require authentication for an API route.
 * Returns user and optional newToken on success, or error Response on failure.
 */
export async function requireAuth(
  request: NextRequest,
): Promise<
  { user: AuthenticatedUser; newToken?: string; error?: never } | { user?: never; error: Response }
> {
  const requestPath = request.nextUrl.pathname;
  const hasCapacitorToken =
    !!request.cookies.get("capacitor-session-token")?.value ||
    !!request.headers.get("X-Capacitor-Session-Token");

  const result = await getAuthenticatedUser(request);

  if (!result.user) {
    // Log when a user with a token gets denied - indicates potential issue
    if (hasCapacitorToken) {
      log.error("AUTH: User with token got 401", {
        path: requestPath,
        reason: result.userNotFound ? "session_invalid" : "auth_failed",
      });
    }

    // Clear session for invalid tokens (forces re-login)
    if (result.userNotFound) {
      const response = new Response(
        JSON.stringify({
          error: "Session invalid",
          code: "SESSION_INVALID",
          message: "Your session has expired. Please sign in again.",
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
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

  return { user: result.user, newToken: result.newToken };
}

/**
 * Helper to add token refresh header to a response.
 * Use this when manually handling responses from requireAuth.
 */
export function addTokenRefreshHeader(response: Response, newToken?: string): Response {
  if (newToken) {
    response.headers.set("X-Refreshed-Token", newToken);
  }
  return response;
}

// Type for route handlers using withAuth
type AuthenticatedRouteHandler = (
  request: NextRequest,
  user: AuthenticatedUser,
  context?: { params: Promise<Record<string, string>> },
) => Promise<Response>;

/**
 * Higher-order function to wrap API route handlers with authentication.
 * Automatically handles auth and token refresh headers.
 *
 * @example
 * export const GET = withAuth(async (request, user) => {
 *   const data = await fetchData(user.id);
 *   return NextResponse.json(data);
 * });
 */
export function withAuth(handler: AuthenticatedRouteHandler) {
  return async (
    request: NextRequest,
    context?: { params: Promise<Record<string, string>> },
  ): Promise<Response> => {
    const authResult = await requireAuth(request);

    if ("error" in authResult && authResult.error) {
      return authResult.error;
    }

    // After the error check, we know we have user (use type assertion for TS)
    const successResult = authResult as { user: AuthenticatedUser; newToken?: string };
    const response = await handler(request, successResult.user, context);

    // Add refresh token header if token was refreshed
    if (successResult.newToken) {
      response.headers.set("X-Refreshed-Token", successResult.newToken);
    }

    return response;
  };
}
