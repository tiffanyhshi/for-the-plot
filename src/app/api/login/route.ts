import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import appleSignin from "apple-signin-auth";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/db";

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
      // Verify the Apple ID token
      try {
        const applePayload = await appleSignin.verifyIdToken(idToken, {
          audience: process.env.APPLE_CLIENT_ID,
          ignoreExpiration: false,
        });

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
