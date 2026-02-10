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

export async function getAuthenticatedUser(request: NextRequest): Promise<AuthResult> {
  const requestPath = request.nextUrl.pathname;

  // Log entry point for EVERY auth check
  log.info("AUTH_CHECK_START", {
    path: requestPath,
    method: request.method,
    hasCookies: request.cookies.size > 0,
    cookieNames: Array.from(request.cookies.getAll().map((c) => c.name)),
  });

  try {
    // Try NextAuth session first (for web)
    log.info("AUTH_CHECK: Checking NextAuth session");
    const session = await getServerSession(authOptions);

    if (session?.user?.email) {
      log.info("AUTH_CHECK: NextAuth session found", {
        userId: session.user.id,
        email: session.user.email,
      });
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

    log.info("AUTH_CHECK: No NextAuth session, checking Capacitor token");

    // Try Capacitor session token (for mobile)
    // Check both cookie and header - header is fallback for iOS WebView cookie issues
    const capacitorTokenFromCookie = request.cookies.get("capacitor-session-token")?.value;
    const capacitorTokenFromHeader = request.headers.get("X-Capacitor-Session-Token");
    const capacitorToken = capacitorTokenFromCookie || capacitorTokenFromHeader;

    // Client debug info - helps diagnose what's happening on client side
    const debugIsNative = request.headers.get("X-Debug-Is-Native");
    const debugHasToken = request.headers.get("X-Debug-Has-Token");
    const debugHasUser = request.headers.get("X-Debug-Has-User");

    log.info("AUTH_CHECK: Token sources", {
      path: requestPath,
      hasTokenInCookie: !!capacitorTokenFromCookie,
      hasTokenInHeader: !!capacitorTokenFromHeader,
      usingSource: capacitorTokenFromCookie ? "cookie" : capacitorTokenFromHeader ? "header" : "none",
      // Client-side debug info (if using authFetch)
      clientDebug: debugIsNative
        ? {
            isNative: debugIsNative,
            hasTokenInStorage: debugHasToken,
            hasUserInStorage: debugHasUser,
          }
        : "no debug headers (old client code?)",
    });

    if (!capacitorToken) {
      log.info("AUTH_CHECK: No capacitor token found (checked cookie and header)", {
        path: requestPath,
      });
      return { user: null };
    }

    const tokenPreview = capacitorToken.substring(0, 20) + "...";
    const tokenLength = capacitorToken.length;
    log.info("AUTH_CHECK: Capacitor token found", {
      path: requestPath,
      tokenPreview,
      tokenLength,
    });

    try {
      // Verify the JWT signature (allow expired tokens - we'll refresh them)
      log.info("AUTH_CHECK: Verifying JWT");
      let decoded: { userId: string; email?: string; name?: string; color?: string; exp?: number; [key: string]: unknown };
      let needsTokenRefresh = false;
      
      try {
        // First try normal verification
        decoded = verify(capacitorToken, process.env.NEXTAUTH_SECRET!) as typeof decoded;
        log.info("AUTH_CHECK: JWT verified successfully", {
          userId: decoded.userId,
          hasEmail: !!decoded.email,
        });
      } catch (jwtError) {
        const errorMsg = jwtError instanceof Error ? jwtError.message : String(jwtError);
        const isExpired = errorMsg.includes("expired");
        
        if (isExpired) {
          // Token is expired - verify signature only, we'll auto-refresh
          log.info("AUTH_CHECK: JWT expired - verifying signature only", {
            path: requestPath,
          });
          
          try {
            decoded = verify(capacitorToken, process.env.NEXTAUTH_SECRET!, {
              ignoreExpiration: true,
            }) as typeof decoded;
            needsTokenRefresh = true;
            log.info("AUTH_CHECK: Expired JWT accepted - will issue refresh token", {
              userId: decoded.userId,
              expiredAt: decoded.exp ? new Date(decoded.exp * 1000).toISOString() : "unknown",
            });
          } catch (refreshError) {
            // Signature is invalid
            log.error("AUTH_CHECK: JWT signature invalid", {
              path: requestPath,
              error: refreshError instanceof Error ? refreshError.message : String(refreshError),
            });
            return { user: null, userNotFound: true };
          }
        } else {
          // Some other JWT error (invalid signature, malformed, etc.)
          log.error("AUTH_CHECK: JWT verification FAILED", {
            path: requestPath,
            error: errorMsg,
            tokenPreview,
            tokenLength,
          });
          return { user: null, userNotFound: true };
        }
      }

      if (!decoded.userId) {
        log.error("AUTH_CHECK: JWT missing userId", { path: requestPath, tokenPreview });
        return { user: null };
      }

      // Now look up the session in database
      log.info("AUTH_CHECK: Looking up session in database", { userId: decoded.userId });
      const dbSession = await SessionRepository.findBySessionToken(capacitorToken);

      // Handle session not found - JWT is valid but session was deleted
      if (!dbSession) {
        log.info("AUTH_CHECK: Session not found in DB - creating new session", {
          userId: decoded.userId,
        });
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
          log.info("AUTH_CHECK: Session created successfully");
        } catch (createError) {
          log.warn("AUTH_CHECK: Could not create session", {
            error: createError instanceof Error ? createError.message : String(createError),
          });
        }
      } else if (!dbSession.isActive) {
        log.info("AUTH_CHECK: Session inactive - reactivating", { sessionId: dbSession.id });
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);
        await prisma.userSession.update({
          where: { id: dbSession.id },
          data: { isActive: true, expiresAt, lastAccessedAt: new Date() },
        });
        log.info("AUTH_CHECK: Session reactivated");
      } else if (dbSession.expiresAt && dbSession.expiresAt < new Date()) {
        log.info("AUTH_CHECK: Session expired - extending", { sessionId: dbSession.id });
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);
        await prisma.userSession.update({
          where: { id: dbSession.id },
          data: { expiresAt, lastAccessedAt: new Date() },
        });
        log.info("AUTH_CHECK: Session extended");
      } else {
        log.info("AUTH_CHECK: Session found and active", {
          sessionId: dbSession.id,
          userId: dbSession.userId,
        });
      }

      // Fetch full user data from database
      log.info("AUTH_CHECK: Fetching user from database", { userId: decoded.userId });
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
        log.info("AUTH_CHECK: User found - auth successful", {
          userId: user.id,
          username: user.username,
          needsTokenRefresh,
        });
        
        // Generate new token if the old one was expired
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
          log.info("AUTH_CHECK: Generated refreshed token for user", {
            userId: user.id,
          });
        }
        
        return { user, newToken };
      } else {
        log.error("AUTH_CHECK: User NOT FOUND in database despite valid JWT", {
          path: requestPath,
          userId: decoded.userId,
        });
        return { user: null, userNotFound: true };
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      log.error("AUTH_CHECK: Capacitor auth error", {
        path: requestPath,
        error: errorMsg,
        stack: errorStack,
      });
      return { user: null };
    }
  } catch (error) {
    log.error("AUTH_CHECK: Top-level authentication error", {
      path: requestPath,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return { user: null };
  }
}

export async function requireAuth(
  request: NextRequest,
): Promise<{ user: AuthenticatedUser; newToken?: string; error?: never } | { user?: never; error: Response }> {
  const requestPath = request.nextUrl.pathname;
  const hasCapacitorToken = !!request.cookies.get("capacitor-session-token")?.value;

  log.info("REQUIRE_AUTH: Starting", {
    path: requestPath,
    hasCapacitorToken,
  });

  const result = await getAuthenticatedUser(request);

  if (!result.user) {
    log.error("REQUIRE_AUTH: Auth failed - returning 401", {
      path: requestPath,
      hasCapacitorToken,
      userNotFound: !!result.userNotFound,
    });

    // CATCH-ALL: Log whenever we're returning 401 to someone with a token
    if (hasCapacitorToken) {
      log.error("OOPS_SCREEN: User with token got 401 - will likely see error screen", {
        path: requestPath,
        reason: result.userNotFound ? "USER_NOT_FOUND" : "AUTH_FAILED",
      });
    }

    // Clear session for: expired token, invalid token, or user deleted
    if (result.userNotFound) {
      log.info("REQUIRE_AUTH: Clearing session - forcing re-login", {
        path: requestPath,
      });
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

  log.info("REQUIRE_AUTH: Success", {
    path: requestPath,
    userId: result.user.id,
    tokenRefreshed: !!result.newToken,
  });

  return { user: result.user, newToken: result.newToken };
}

/**
 * Helper to add token refresh header to a NextResponse.
 * Call this when returning responses from API routes that use requireAuth.
 */
export function addTokenRefreshHeader(response: Response, newToken?: string): Response {
  if (newToken) {
    response.headers.set("X-Refreshed-Token", newToken);
  }
  return response;
}
