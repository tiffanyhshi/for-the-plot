"use client";

import { Capacitor } from "@capacitor/core";

/**
 * Gets auth headers for API requests.
 * On Capacitor, includes the session token from localStorage as a header
 * since httpOnly cookies don't work reliably in iOS WebViews.
 */
export function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};

  if (typeof window === "undefined") {
    return headers;
  }

  // Send token via header for Capacitor (iOS WebView doesn't reliably send cookies)
  if (Capacitor.isNativePlatform()) {
    const token = localStorage.getItem("capacitor-session-token");
    if (token) {
      headers["X-Capacitor-Session-Token"] = token;
    }
  }

  return headers;
}

/**
 * Creates fetch options with auth headers included.
 * Also handles auto-refresh of expired tokens via X-Refreshed-Token header.
 */
export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const authHeaders = getAuthHeaders();
  const headers = {
    ...authHeaders,
    ...(options.headers || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  // Check for refreshed token in response header
  if (typeof window !== "undefined") {
    const refreshedToken = response.headers.get("X-Refreshed-Token");
    if (refreshedToken) {
      localStorage.setItem("capacitor-session-token", refreshedToken);
    }
  }

  return response;
}

