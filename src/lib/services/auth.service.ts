import { Capacitor } from "@capacitor/core";
import { GoogleAuth } from "@codetrix-studio/capacitor-google-auth";
import { SignInWithApple } from "@capacitor-community/apple-sign-in";
import {
  signIn as nextAuthSignIn,
  signOut as nextAuthSignOut,
} from "next-auth/react";

export interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  color?: string | null;
  username?: string | null;
  isProfilePublic?: boolean;
}

export interface AuthResult {
  success: boolean;
  user?: AuthUser;
  error?: string;
}

export type AuthProvider = "google" | "apple";

class AuthService {
  private isCapacitor = false;

  constructor() {
    this.isCapacitor = Capacitor.isNativePlatform();

    // Initialize Google Auth for Capacitor
    if (this.isCapacitor) {
      this.initializeGoogleAuth();
    }
  }

  private async initializeGoogleAuth() {
    try {
      await GoogleAuth.initialize({
        clientId: process.env.NEXT_PUBLIC_GOOGLE_IOS_CLIENT_ID!, // iOS-specific client ID
        scopes: ["profile", "email"],
        grantOfflineAccess: true,
      });
    } catch (error) {
      console.error("Failed to initialize Google Auth:", error);
    }
  }

  async signIn(provider: AuthProvider = "google"): Promise<AuthResult> {
    try {
      if (this.isCapacitor) {
        return await this.signInWithCapacitor(provider);
      } else {
        return await this.signInWithNextAuth(provider);
      }
    } catch (error) {
      console.error("Sign in error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Authentication failed",
      };
    }
  }

  private async signInWithCapacitor(
    provider: AuthProvider,
  ): Promise<AuthResult> {
    console.log(`🔄 Capacitor sign-in started with provider: ${provider}`);

    try {
      let idToken: string;
      let authData: {
        provider: string;
        idToken: string;
        authorizationCode?: string;
        user?:
          | string
          | {
              name?: {
                firstName?: string;
                lastName?: string;
              };
            };
      };

      if (provider === "google") {
        console.log("📱 Using Google OAuth for iOS");
        console.log(
          `🆔 iOS Client ID: ${process.env.NEXT_PUBLIC_GOOGLE_IOS_CLIENT_ID?.slice(-20)}`,
        );
        // Sign in with Google using Capacitor plugin
        const result = await GoogleAuth.signIn();

        if (!result.authentication?.idToken) {
          throw new Error("No ID token received from Google");
        }

        idToken = result.authentication.idToken;
        authData = { provider: "google", idToken };
      } else if (provider === "apple") {
        // Sign in with Apple using Capacitor plugin
        const result = await SignInWithApple.authorize({
          clientId: process.env.NEXT_PUBLIC_APPLE_CLIENT_ID!,
          redirectURI: process.env.NEXT_PUBLIC_APPLE_REDIRECT_URI!,
          scopes: "name email",
          state: "state",
          nonce: "nonce",
        });

        if (!result.response?.identityToken) {
          throw new Error("No identity token received from Apple");
        }

        idToken = result.response.identityToken;
        authData = {
          provider: "apple",
          idToken,
          authorizationCode: result.response.authorizationCode,
          user: result.response.user,
        };
      } else {
        throw new Error(`Unsupported provider: ${provider}`);
      }

      // Send the auth data to our custom login endpoint
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(authData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      if (data.success && data.user) {
        console.log("✅ Login successful, storing user data:", {
          userId: data.user.id,
          email: data.user.email,
          hasToken: !!data.sessionToken,
        });

        // Store user data and session token in localStorage for persistence
        localStorage.setItem("capacitor-user", JSON.stringify(data.user));
        localStorage.setItem("capacitor-session-token", data.sessionToken);

        console.log("💾 Stored in localStorage:", {
          user: localStorage.getItem("capacitor-user") ? "✅" : "❌",
          token: localStorage.getItem("capacitor-session-token") ? "✅" : "❌",
        });

        return {
          success: true,
          user: data.user,
        };
      } else {
        console.error("❌ Login response invalid:", data);
        throw new Error("Invalid response from server");
      }
    } catch (error) {
      console.error("Capacitor sign in error:", error);
      throw error;
    }
  }

  private async signInWithNextAuth(
    provider: AuthProvider,
  ): Promise<AuthResult> {
    try {
      const result = await nextAuthSignIn(provider, { redirect: false });

      if (result?.error) {
        throw new Error(result.error);
      }

      // NextAuth handles the session automatically
      return {
        success: true,
      };
    } catch (error) {
      console.error("NextAuth sign in error:", error);
      throw error;
    }
  }

  async signOut(): Promise<void> {
    console.log(
      `🚪 Starting sign out process... Platform: ${this.isCapacitor ? "Capacitor" : "Web"}`,
    );

    try {
      if (this.isCapacitor) {
        console.log("📱 Using Capacitor sign out");
        await this.signOutCapacitor();
      } else {
        console.log("🌐 Using NextAuth sign out");
        await this.signOutNextAuth();
      }
      console.log("✅ Sign out completed successfully");
    } catch (error) {
      console.error("❌ Sign out error:", error);
      throw error; // Re-throw so the UI can handle it
    }
  }

  private async signOutCapacitor(): Promise<void> {
    try {
      console.log("📱 Step 1: Signing out from Google Auth...");
      // Sign out from Google
      await GoogleAuth.signOut();
      console.log("✅ Google Auth sign out successful");

      console.log("📱 Step 2: Clearing localStorage...");
      // Clear local storage
      localStorage.removeItem("capacitor-user");
      localStorage.removeItem("capacitor-session-token");
      console.log("✅ localStorage cleared");

      console.log("📱 Step 3: Calling logout endpoint...");
      // Call logout endpoint to clear server-side session
      const response = await fetch("/api/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        console.warn(
          "⚠️ Logout endpoint returned non-OK status:",
          response.status,
        );
      } else {
        console.log("✅ Server-side logout successful");
      }
    } catch (error) {
      console.error("❌ Capacitor sign out error:", error);
      // Still clear local storage even if Google sign out fails
      console.log("🧹 Force clearing localStorage due to error...");
      localStorage.removeItem("capacitor-user");
      localStorage.removeItem("capacitor-session-token");
      throw error; // Re-throw to let the caller handle it
    }
  }

  private async signOutNextAuth(): Promise<void> {
    await nextAuthSignOut({ redirect: false });
  }

  getStoredUser(): AuthUser | null {
    if (!this.isCapacitor) {
      return null; // NextAuth manages sessions differently
    }

    try {
      const storedUser = localStorage.getItem("capacitor-user");
      const user = storedUser ? JSON.parse(storedUser) : null;
      console.log("🔍 Getting stored user:", {
        hasStoredData: !!storedUser,
        userId: user?.id,
        isCapacitor: this.isCapacitor,
      });
      return user;
    } catch (error) {
      console.error("Failed to get stored user:", error);
      return null;
    }
  }

  updateStoredUser(user: AuthUser): void {
    if (!this.isCapacitor) {
      return; // NextAuth manages sessions differently
    }

    try {
      localStorage.setItem("capacitor-user", JSON.stringify(user));
      console.log("✅ Updated stored user:", {
        userId: user.id,
        name: user.name,
      });
    } catch (error) {
      console.error("Failed to update stored user:", error);
    }
  }

  getStoredSessionToken(): string | null {
    if (!this.isCapacitor) {
      return null; // NextAuth uses HTTP-only cookies
    }

    return localStorage.getItem("capacitor-session-token");
  }

  isAuthenticated(): boolean {
    if (!this.isCapacitor) {
      return false; // NextAuth session is handled by useSession hook
    }

    const user = this.getStoredUser();
    const token = this.getStoredSessionToken();
    return !!(user && token);
  }

  getPlatform(): "capacitor" | "web" {
    return this.isCapacitor ? "capacitor" : "web";
  }
}

export const authService = new AuthService();
