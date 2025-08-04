import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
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
  signOut: () => Promise<void>;
  error: string | null;
}

export const useAuth = (): UseAuthReturn => {
  const { data: nextAuthSession, status: nextAuthStatus } = useSession();
  const [capacitorUser, setCapacitorUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const platform = authService.getPlatform();
  const isCapacitor = platform === "capacitor";

  // Load Capacitor user from localStorage on mount
  useEffect(() => {
    if (isCapacitor) {
      const storedUser = authService.getStoredUser();
      setCapacitorUser(storedUser);
      setIsLoading(false);
    } else {
      // For web, loading state is managed by NextAuth
      setIsLoading(nextAuthStatus === "loading");
    }
  }, [isCapacitor, nextAuthStatus]);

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
        setCapacitorUser(result.user);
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

  const signOut = async (): Promise<void> => {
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
      
      // Force a page reload on successful sign out to reset all state
      if (typeof window !== "undefined") {
        window.location.href = "/";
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
