import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  authService,
  AuthUser,
  AuthResult,
  AuthProvider,
} from "../services/auth.service";

export interface UseAuthReturn {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  platform: "capacitor" | "web";
  signIn: (provider?: AuthProvider) => Promise<AuthResult>;
  signOut: (redirectUrl?: string) => Promise<void>;
  error: string | null;
}

export const useAuth = (): UseAuthReturn => {
  const { data: nextAuthSession, status: nextAuthStatus } = useSession();
  const queryClient = useQueryClient();
  const [capacitorUser, setCapacitorUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const platform = authService.getPlatform();
  const isCapacitor = platform === "capacitor";

  // Add unique identifier to track multiple hook instances
  const hookId = useState(() => Math.random().toString(36).substr(2, 9))[0];
  console.log(`🔧 useAuth hook [${hookId}] initialized`);

  // IMMEDIATE CHECK - Load user from localStorage if missing
  console.log(`🚨 [${hookId}] IMMEDIATE CHECK:`, {
    isCapacitor,
    hasCapacitorUser: !!capacitorUser,
    hasLocalStorage: isCapacitor ? !!authService.getStoredUser() : false,
  });

  // If we're on Capacitor and capacitorUser is null but localStorage has data, fix it immediately
  if (isCapacitor && !capacitorUser && authService.getStoredUser()) {
    console.log(
      `🔧 [${hookId}] IMMEDIATE FIX: Setting capacitorUser from localStorage`,
    );
    const storedUser = authService.getStoredUser();
    console.log(`🔧 [${hookId}] Retrieved for immediate fix:`, storedUser);
    setCapacitorUser(storedUser);
  }

  // Load Capacitor user from localStorage on mount
  useEffect(() => {
    console.log(`🔄 [${hookId}] Mount effect TRIGGERED:`, {
      isCapacitor,
      nextAuthStatus,
      timestamp: new Date().toISOString(),
    });

    if (isCapacitor) {
      try {
        const storedUser = authService.getStoredUser();
        console.log(`📱 [${hookId}] Mount: Retrieved stored user:`, {
          hasStoredUser: !!storedUser,
          email: storedUser?.email,
          userId: storedUser?.id,
          currentCapacitorUser: capacitorUser?.email || "null",
        });

        // Only set if different
        if (
          storedUser &&
          (!capacitorUser || capacitorUser.id !== storedUser.id)
        ) {
          console.log(
            `📱 [${hookId}] Mount: Setting capacitorUser (was different)`,
          );
          setCapacitorUser(storedUser);
        } else {
          console.log(
            `📱 [${hookId}] Mount: capacitorUser already correct, skipping`,
          );
        }

        setIsLoading(false);
      } catch (error) {
        console.error(`❌ [${hookId}] Mount effect error:`, error);
        setCapacitorUser(null);
        setIsLoading(false);
      }
    } else {
      // For web, loading state is managed by NextAuth
      console.log(`🌐 [${hookId}] Mount: Web platform, using NextAuth status`);
      setIsLoading(nextAuthStatus === "loading");
    }
  }, []); // Empty dependency array to run only once on mount

  // Update loading state for web when NextAuth status changes
  useEffect(() => {
    if (!isCapacitor) {
      setIsLoading(nextAuthStatus === "loading");
    }
  }, [nextAuthStatus, isCapacitor]);

  // Clear error when authentication state changes
  useEffect(() => {
    setError(null);
  }, [capacitorUser, nextAuthSession]);

  const signIn = async (
    provider: AuthProvider = "google",
  ): Promise<AuthResult> => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await authService.signIn(provider);

      if (result.success && isCapacitor && result.user) {
        console.log("✅ useAuth: Sign-in successful, updating user state");
        console.log("🎯 About to call setCapacitorUser with:", {
          email: result.user.email,
          id: result.user.id,
        });
        setCapacitorUser(result.user);
        console.log("🎯 Called setCapacitorUser");

        // Invalidate all user-related queries to refresh data
        console.log("🔄 Invalidating React Query caches...");
        queryClient.invalidateQueries({ queryKey: ["user-profile"] });
        queryClient.invalidateQueries({ queryKey: ["alignment"] });
        queryClient.invalidateQueries({ queryKey: ["group"] });
        console.log("✅ Query caches invalidated");
      } else if (!result.success && result.error) {
        setError(result.error);
      }

      return result;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Authentication failed";
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async (redirectUrl: string = "/"): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log("🔄 useAuth: Starting sign out...");
      await authService.signOut();

      if (isCapacitor) {
        console.log("📱 useAuth: Clearing Capacitor user state...");
        setCapacitorUser(null);
      }

      console.log("✅ useAuth: Sign out completed successfully");

      // Clear all React Query caches
      console.log("🔄 Clearing React Query caches...");
      queryClient.clear();
      console.log("✅ Query caches cleared");

      // Redirect to specified URL
      if (typeof window !== "undefined") {
        window.location.href = redirectUrl;
      }
    } catch (err) {
      console.error("❌ useAuth: Sign out error:", err);
      setError(err instanceof Error ? err.message : "Sign out failed");
    } finally {
      setIsLoading(false);
    }
  };

  // Determine current user based on platform
  const user: AuthUser | null = isCapacitor
    ? capacitorUser
    : nextAuthSession?.user
      ? {
          id: nextAuthSession.user.id,
          email: nextAuthSession.user.email!,
          name: nextAuthSession.user.name,
          image: nextAuthSession.user.image,
          color: nextAuthSession.user.color,
        }
      : null;

  // Track capacitorUser state changes
  useEffect(() => {
    console.log(`👤 [${hookId}] capacitorUser CHANGED:`, {
      hasCapacitorUser: !!capacitorUser,
      email: capacitorUser?.email,
      timestamp: new Date().toISOString(),
    });
  }, [capacitorUser, hookId]);

  console.log("🐞 Debug values:");
  console.log("isCapacitor:", isCapacitor);
  console.log("capacitorUser:", capacitorUser);
  console.log("authService.isAuthenticated():", authService.isAuthenticated());

  // Determine authentication status
  const isAuthenticated = isCapacitor
    ? !!capacitorUser && authService.isAuthenticated()
    : !!nextAuthSession;

  return {
    user,
    isAuthenticated,
    isLoading,
    platform,
    signIn,
    signOut,
    error,
  };
};
