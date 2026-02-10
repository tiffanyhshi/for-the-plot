"use client";

import { useEffect, useRef, useCallback } from "react";
import { useSession } from "next-auth/react";
import { authFetch, getAuthHeaders } from "@/lib/auth-fetch";

interface AppOpenState {
  appOpenId: string | null;
  platform: "web" | "ios" | "android";
}

// Detect platform based on user agent and Capacitor
function detectPlatform(): "web" | "ios" | "android" {
  if (typeof window === "undefined") return "web";

  // Check for Capacitor
  const isCapacitor = !!(window as unknown as { Capacitor?: unknown }).Capacitor;

  if (isCapacitor) {
    const userAgent = navigator.userAgent.toLowerCase();
    if (userAgent.includes("iphone") || userAgent.includes("ipad")) {
      return "ios";
    }
    if (userAgent.includes("android")) {
      return "android";
    }
  }

  return "web";
}

// Get device info
function getDeviceInfo() {
  if (typeof window === "undefined") return {};

  return {
    userAgent: navigator.userAgent,
    language: navigator.language,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    pixelRatio: window.devicePixelRatio,
  };
}

/**
 * Hook to track app opens and session duration
 *
 * Usage:
 * ```tsx
 * function App() {
 *   useAppOpenTracking();
 *   return <div>...</div>;
 * }
 * ```
 */
export function useAppOpenTracking() {
  const { data: session, status } = useSession();
  const stateRef = useRef<AppOpenState>({
    appOpenId: null,
    platform: "web",
  });

  // Record app open
  const recordAppOpen = useCallback(async () => {
    if (!session?.user?.id) return;

    try {
      const platform = detectPlatform();
      stateRef.current.platform = platform;

      const response = await authFetch("/api/v1/app-opens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform,
          deviceInfo: getDeviceInfo(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        stateRef.current.appOpenId = data.appOpen.id;
      }
    } catch {
      // Failed to record app open - silently handled
    }
  }, [session?.user?.id]);

  // Update app status (backgrounded or closed)
  const updateAppStatus = useCallback(async (status: "BACKGROUNDED" | "CLOSED") => {
    if (!stateRef.current.appOpenId) return;

    try {
      // Use raw fetch with keepalive for beforeunload reliability
      // authFetch doesn't support keepalive, so we manually add auth headers
      await fetch(`/api/v1/app-opens/${stateRef.current.appOpenId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        credentials: "include",
        body: JSON.stringify({ status }),
        keepalive: true,
      });

      if (status === "CLOSED") {
        stateRef.current.appOpenId = null;
      }
    } catch {
      // Failed to update app status - silently handled
    }
  }, []);

  // Track app open on mount and visibility changes
  useEffect(() => {
    if (status !== "authenticated") return;

    // Record initial app open
    recordAppOpen();

    // Handle visibility changes (tab switching, app backgrounding)
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        updateAppStatus("BACKGROUNDED");
      } else if (document.visibilityState === "visible") {
        // If we were backgrounded, record a new open
        if (!stateRef.current.appOpenId) {
          recordAppOpen();
        }
      }
    };

    // Handle page unload
    const handleBeforeUnload = () => {
      updateAppStatus("CLOSED");
    };

    // Handle page hide (more reliable on mobile)
    const handlePageHide = () => {
      updateAppStatus("CLOSED");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);

    // Capture stateRef.current for cleanup
    const currentStateRef = stateRef.current;

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);

      // Clean up on unmount
      if (currentStateRef.appOpenId) {
        updateAppStatus("CLOSED");
      }
    };
  }, [status, recordAppOpen, updateAppStatus]);

  return {
    appOpenId: stateRef.current.appOpenId,
    platform: stateRef.current.platform,
  };
}
