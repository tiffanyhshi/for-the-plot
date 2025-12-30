import { NextRequest, NextResponse } from "next/server";
import { OAuth2Client } from "google-auth-library";
import appleSignin from "apple-signin-auth";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/db";
import { SessionRepository } from "@/lib/repositories";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getR2Client, getR2BucketName, getPublicUrl, generateObjectKey, getThumbnailKey } from "@/lib/r2";
import sharp from "sharp";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Download and upload profile image to R2
 */
async function uploadProfileImageToR2(imageUrl: string, userId: string): Promise<{ r2Url: string; objectKey: string } | null> {
  try {
    // Download image
    const response = await fetch(imageUrl);
    if (!response.ok) {
      console.error("[Auth] Failed to download profile image:", response.statusText);
      return null;
    }
    const arrayBuffer = await response.arrayBuffer();
    const imageBuffer = Buffer.from(arrayBuffer);

    // Process full-size image (400x400)
    const fullSizeImage = await sharp(imageBuffer)
      .resize(400, 400, { fit: "cover", position: "center" })
      .jpeg({ quality: 80 })
      .toBuffer();

    // Process thumbnail (100x100)
    const thumbnail = await sharp(imageBuffer)
      .resize(100, 100, { fit: "cover", position: "center" })
      .jpeg({ quality: 70 })
      .toBuffer();

    // Generate object keys
    const objectKey = generateObjectKey(userId, "profile.jpg", "profile");
    const thumbnailKey = getThumbnailKey(objectKey);

    // Upload to R2
    const r2Client = getR2Client();
    const bucketName = getR2BucketName();

    await r2Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
        Body: fullSizeImage,
        ContentType: "image/jpeg",
      }),
    );

    await r2Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: thumbnailKey,
        Body: thumbnail,
        ContentType: "image/jpeg",
      }),
    );

    const publicUrl = getPublicUrl(objectKey);
    
    return { r2Url: publicUrl, objectKey };
  } catch (error) {
    console.error("[Auth] Error uploading profile image to R2:", error);
    return null;
  }
}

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
          console.error("[Auth] Google token verification failed:", {
            provider: "google",
            iosError: iosError instanceof Error ? iosError.message : "Unknown",
            webError: webError instanceof Error ? webError.message : "Unknown",
          });
          return NextResponse.json({ error: "Invalid Google token" }, { status: 401 });
        }
      }

      if (!payload || !payload.email) {
        console.error("[Auth] Google token missing email");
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
          console.error("[Auth] Apple token missing email");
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
        console.error("[Auth] Apple token verification failed:", {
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
    console.error("[Auth] Login error:", {
      error: error instanceof Error ? error.message : "Unknown",
      stack: error instanceof Error ? error.stack : undefined,
    });
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
