import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import AppleProvider from "next-auth/providers/apple";
import { prisma } from "./db";
import { uploadProfileImageToR2 } from "./auth-utils";
import { serviceLoggers } from "@/lib/services/logger.service";

const log = serviceLoggers.auth;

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
          log.error(
            "Database error during sign in",
            error instanceof Error ? error : { error: String(error) },
          );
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
          log.error(
            "Database error during session",
            error instanceof Error ? error : { error: String(error) },
          );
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
