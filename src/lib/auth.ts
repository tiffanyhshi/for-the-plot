import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import AppleProvider from "next-auth/providers/apple";
import { prisma } from "./db";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getR2Client, getR2BucketName, getPublicUrl, generateObjectKey, getThumbnailKey } from "./r2";
import sharp from "sharp";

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

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        },
      },
    }),
    AppleProvider({
      clientId: process.env.APPLE_CLIENT_ID!,
      clientSecret: process.env.APPLE_CLIENT_SECRET!,
    }),
  ],
  debug: process.env.NODE_ENV === "development",
  callbacks: {
    async signIn({ user, account }) {
      // Custom user creation/update logic
      if (account?.provider === "google" && user.email) {
        try {
          const existingUser = await prisma.user.findUnique({
            where: { email: user.email },
          });

          if (!existingUser) {
            // Create user with temporary image URL
            const newUser = await prisma.user.create({
              data: {
                email: user.email,
                name: user.name,
                image: user.image,
              },
            });

            // If user has a profile picture, upload to R2
            if (user.image) {
              const uploadResult = await uploadProfileImageToR2(user.image, newUser.id);
              if (uploadResult) {
                // Update user with R2 URL and objectKey
                await prisma.user.update({
                  where: { id: newUser.id },
                  data: {
                    image: uploadResult.r2Url,
                    imageObjectKey: uploadResult.objectKey,
                  },
                });
              }
            }
          }
          return true;
        } catch (error) {
          console.error("Database error during sign in:", error);
          return true; // Allow sign in even if DB fails
        }
      }
      return true;
    },
    async session({ session }) {
      if (session?.user?.email) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              color: true,
              username: true,
              isProfilePublic: true,
            },
          });
          if (dbUser) {
            session.user.id = dbUser.id;
            session.user.name = dbUser.name;
            session.user.image = dbUser.image;
            session.user.color = dbUser.color;
            session.user.username = dbUser.username;
            session.user.isProfilePublic = dbUser.isProfilePublic;
          }
        } catch (error) {
          console.error("Database error during session:", error);
        }
      }
      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
      }
      return token;
    },
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
