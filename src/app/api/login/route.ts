import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import appleSignin from "apple-signin-auth";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/db";
import { SessionRepository } from "@/lib/repositories";
import { uploadProfileImageToR2 } from "@/lib/auth-utils";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.auth;

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export async function POST(request: NextRequest) {
  try {
    const { provider, idToken, user: appleUser } = await request.json();

    if (!provider || !idToken) {
      return NextResponse.json({ error: "Provider and ID token are required" }, { status: 400 });
    }

    let email: string;
    let name: string | null = null;
    let picture: string | null = null;

    if (provider === "google") {
      // Verify the Google ID token against both web and iOS client IDs
      let ticket;
      let payload;

      try {
        // Try iOS client ID first (for mobile app)
        ticket = await googleClient.verifyIdToken({
          idToken: idToken,
          audience: process.env.GOOGLE_IOS_CLIENT_ID,
        });
        payload = ticket.getPayload();
      } catch (iosError) {
        try {
          // Fallback to web client ID (for web app)
          ticket = await googleClient.verifyIdToken({
            idToken: idToken,
            audience: process.env.GOOGLE_CLIENT_ID,
          });
          payload = ticket.getPayload();
        } catch (webError) {
          log.error("Google token verification failed", {
            provider: "google",
            iosError: iosError instanceof Error ? iosError.message : "Unknown",
            webError: webError instanceof Error ? webError.message : "Unknown",
          });
          return NextResponse.json({ error: "Invalid Google token" }, { status: 401 });
        }
      }

      if (!payload || !payload.email) {
        log.error("Google token missing email");
        return NextResponse.json({ error: "Invalid Google token payload" }, { status: 401 });
      }

      email = payload.email;
      name = payload.name || null;
      picture = payload.picture || null;
    } else if (provider === "apple") {
      // Verify the Apple ID token
      // For native iOS apps, Apple uses the App ID as audience
      // For web apps, Apple uses the Service ID as audience
      try {
        let applePayload;
        const serviceId = process.env.APPLE_CLIENT_ID;
        const appId = serviceId?.replace(".service", "");

        try {
          // Try App ID first (most common for native iOS)
          applePayload = await appleSignin.verifyIdToken(idToken, {
            audience: appId,
            ignoreExpiration: false,
          });
        } catch {
          // Fallback to Service ID (for web)
          applePayload = await appleSignin.verifyIdToken(idToken, {
            audience: serviceId,
            ignoreExpiration: false,
          });
        }

        if (!applePayload || !applePayload.email) {
          log.error("Apple token missing email");
          return NextResponse.json({ error: "Invalid Apple token" }, { status: 401 });
        }

        email = applePayload.email;
        // Apple only provides name on first sign-in
        if (appleUser && typeof appleUser === "object" && appleUser.name) {
          name =
            `${appleUser.name.firstName || ""} ${appleUser.name.lastName || ""}`.trim() || null;
        }
        picture = null; // Apple doesn't provide profile pictures
      } catch (error) {
        log.error("Apple token verification failed", {
          provider: "apple",
          error: error instanceof Error ? error.message : "Unknown",
        });
        return NextResponse.json({ error: "Invalid Apple token" }, { status: 401 });
      }
    } else {
      return NextResponse.json({ error: "Unsupported provider" }, { status: 400 });
    }

    // Find or create user in database
    let user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        color: true,
        username: true,
        isProfilePublic: true,
      },
    });

    if (!user) {
      // Create new user with temporary ID to generate objectKey
      const tempUser = await prisma.user.create({
        data: {
          email,
          name,
          image: picture, // Temporary, will update if R2 upload succeeds
        },
        select: {
          id: true,
          email: true,
          name: true,
          image: true,
          color: true,
          username: true,
          isProfilePublic: true,
        },
      });

      user = tempUser;

      // If user has a profile picture, upload to R2
      if (picture) {
        const uploadResult = await uploadProfileImageToR2(picture, tempUser.id);
        if (uploadResult) {
          // Update user with R2 URL and objectKey
          user = await prisma.user.update({
            where: { id: tempUser.id },
            data: {
              image: uploadResult.r2Url,
              imageObjectKey: uploadResult.objectKey,
            },
            select: {
              id: true,
              email: true,
              name: true,
              image: true,
              color: true,
              username: true,
              isProfilePublic: true,
            },
          });
        }
      }
    }

    // Create a custom JWT token for the mobile app
    const sessionToken = jwt.sign(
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

    // Collect device information for session tracking
    const userAgent = request.headers.get("user-agent") || undefined;
    const ipAddress =
      request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || undefined;

    const deviceInfo = {
      userAgent,
      platform: "mobile",
      appVersion: request.headers.get("x-app-version") || undefined,
      deviceModel: request.headers.get("x-device-model") || undefined,
      operatingSystem:
        request.headers.get("x-os") ||
        (userAgent?.includes("iPhone")
          ? "iOS"
          : userAgent?.includes("Android")
            ? "Android"
            : undefined),
      authProvider: provider,
      loginTimestamp: new Date().toISOString(),
    };

    // Create session record for tracking
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

    try {
      const createdSession = await SessionRepository.createSession({
        userId: user.id,
        sessionToken,
        platform: "capacitor",
        deviceInfo,
        ipAddress,
        expiresAt,
      });
      log.info("Session created successfully", {
        sessionId: createdSession.id,
        userId: createdSession.userId,
        tokenPreview: sessionToken.substring(0, 30) + "...",
        expiresAt: createdSession.expiresAt?.toISOString(),
      });
    } catch (sessionError) {
      log.error(
        "Failed to create session in database",
        sessionError instanceof Error ? sessionError : { error: String(sessionError) },
      );
      // Don't fail the login - the user can still use the JWT
      // But this is a warning sign that something is wrong
    }

    // Set the session cookie for consistency with NextAuth
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
        color: user.color,
        username: user.username,
        isProfilePublic: user.isProfilePublic,
      },
      sessionToken,
    });

    // Set httpOnly cookie with the session token
    response.cookies.set("capacitor-session-token", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "none",
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: "/",
    });

    return response;
  } catch (error) {
    log.error(
      "Login error",
      { error: error instanceof Error ? error.message : "Unknown" },
      error instanceof Error ? error : undefined,
    );
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
