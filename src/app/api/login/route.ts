import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import appleSignin from "apple-signin-auth";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/db";
import { SessionRepository } from "@/lib/repositories";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export async function POST(request: NextRequest) {
  try {
    const { provider, idToken, user: appleUser } = await request.json();

    if (!provider || !idToken) {
      return NextResponse.json(
        { error: "Provider and ID token are required" },
        { status: 400 },
      );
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
        console.log("🔍 Verifying Google token against iOS client ID...");
        ticket = await googleClient.verifyIdToken({
          idToken: idToken,
          audience: process.env.GOOGLE_IOS_CLIENT_ID,
        });
        payload = ticket.getPayload();
        console.log("✅ Google token verified successfully with iOS client ID");
      } catch (iosError) {
        console.log("❌ iOS client verification failed, trying web client...");
        try {
          // Fallback to web client ID (for web app)
          console.log("🔍 Verifying Google token against web client ID...");
          ticket = await googleClient.verifyIdToken({
            idToken: idToken,
            audience: process.env.GOOGLE_CLIENT_ID,
          });
          payload = ticket.getPayload();
          console.log(
            "✅ Google token verified successfully with web client ID",
          );
        } catch (webError) {
          console.error("❌ Token verification failed for both clients:", {
            iosError: iosError.message,
            webError: webError.message,
          });
          return NextResponse.json(
            { error: "Invalid Google token for both web and iOS clients" },
            { status: 401 },
          );
        }
      }

      if (!payload || !payload.email) {
        return NextResponse.json(
          { error: "Invalid Google token payload" },
          { status: 401 },
        );
      }

      email = payload.email;
      name = payload.name || null;
      picture = payload.picture || null;
    } else if (provider === "apple") {
      // First decode the JWT token to inspect its contents
      try {
        const decodedAppleToken = jwt.decode(idToken, { complete: true });
        console.log(
          "🍎 Apple JWT Token Headers:",
          JSON.stringify(decodedAppleToken?.header, null, 2),
        );
        console.log(
          "🍎 Apple JWT Token Payload:",
          JSON.stringify(decodedAppleToken?.payload, null, 2),
        );

        if (
          decodedAppleToken?.payload &&
          typeof decodedAppleToken.payload === "object" &&
          "aud" in decodedAppleToken.payload
        ) {
          console.log(
            "🍎 Apple JWT Audience (aud):",
            decodedAppleToken.payload.aud,
          );
          console.log(
            "🍎 Expected Apple Client ID:",
            process.env.APPLE_CLIENT_ID,
          );
          console.log(
            "🍎 Audience matches expected?",
            decodedAppleToken.payload.aud === process.env.APPLE_CLIENT_ID,
          );
        }
      } catch (decodeError) {
        console.error(
          "🍎 Failed to decode Apple JWT for inspection:",
          decodeError,
        );
      }

      // Verify the Apple ID token
      // For native iOS apps, Apple uses the App ID as audience
      // For web apps, Apple uses the Service ID as audience
      // We need to accept both as valid
      try {
        let applePayload;
        const serviceId = process.env.APPLE_CLIENT_ID; // com.tiffanyshi.fortheplot.service
        const appId = serviceId?.replace(".service", ""); // com.tiffanyshi.fortheplot

        console.log("🍎 Apple verification - Service ID:", serviceId);
        console.log("🍎 Apple verification - App ID:", appId);

        try {
          // Try App ID first (most common for native iOS)
          console.log("🍎 Attempting verification with App ID:", appId);
          applePayload = await appleSignin.verifyIdToken(idToken, {
            audience: appId,
            ignoreExpiration: false,
          });
          console.log("✅ Apple token verified with App ID (native iOS)");
        } catch (appIdError) {
          console.log("❌ App ID verification failed, trying Service ID...");
          // Fallback to Service ID (for web)
          console.log("🍎 Attempting verification with Service ID:", serviceId);
          applePayload = await appleSignin.verifyIdToken(idToken, {
            audience: serviceId,
            ignoreExpiration: false,
          });
          console.log("✅ Apple token verified with Service ID (web)");
        }

        if (!applePayload || !applePayload.email) {
          return NextResponse.json(
            { error: "Invalid Apple token" },
            { status: 401 },
          );
        }

        email = applePayload.email;
        // Apple only provides name on first sign-in
        if (appleUser && typeof appleUser === "object" && appleUser.name) {
          name =
            `${appleUser.name.firstName || ""} ${appleUser.name.lastName || ""}`.trim() ||
            null;
        }
        picture = null; // Apple doesn't provide profile pictures
      } catch (error) {
        console.error("Apple token verification failed:", error);
        return NextResponse.json(
          { error: "Invalid Apple token" },
          { status: 401 },
        );
      }
    } else {
      return NextResponse.json(
        { error: "Unsupported provider" },
        { status: 400 },
      );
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
      },
    });

    if (!user) {
      // Create new user
      user = await prisma.user.create({
        data: {
          email,
          name,
          image: picture,
        },
        select: {
          id: true,
          email: true,
          name: true,
          image: true,
          color: true,
        },
      });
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
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      undefined;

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

    await SessionRepository.createSession({
      userId: user.id,
      sessionToken,
      platform: "capacitor",
      deviceInfo,
      ipAddress,
      expiresAt,
    });

    // Set the session cookie for consistency with NextAuth
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
        color: user.color,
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
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 },
    );
  }
}
