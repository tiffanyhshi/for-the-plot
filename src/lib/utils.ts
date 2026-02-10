import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { Capacitor } from "@capacitor/core";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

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

  // Debug info - always send these so server can log what's happening
  const isNativePlatform = Capacitor.isNativePlatform();
  const hasStoredToken = !!localStorage.getItem("capacitor-session-token");
  const hasStoredUser = !!localStorage.getItem("capacitor-user");

  headers["X-Debug-Is-Native"] = String(isNativePlatform);
  headers["X-Debug-Has-Token"] = String(hasStoredToken);
  headers["X-Debug-Has-User"] = String(hasStoredUser);

  if (isNativePlatform) {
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

/**
 * Custom error class for API errors that require session clearing
 */
export class SessionInvalidError extends Error {
  constructor(message: string = "Your session is no longer valid. Please sign in again.") {
    super(message);
    this.name = "SessionInvalidError";
  }
}

/**
 * Handles API response and checks for session invalid errors.
 * If SESSION_INVALID or USER_NOT_FOUND, clears local session and throws SessionInvalidError.
 */
export async function handleApiResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    // Try to parse error response
    let errorData: { error?: string; code?: string; message?: string } = {};
    try {
      errorData = await response.json();
    } catch {
      // Response body isn't JSON
    }

    // Check for session invalid errors - user needs to re-authenticate
    // SESSION_INVALID: expired token, invalid token, or user deleted
    if (errorData.code === "USER_NOT_FOUND" || errorData.code === "SESSION_INVALID") {
      // Clear capacitor session from localStorage
      if (typeof window !== "undefined") {
        localStorage.removeItem("capacitor-user");
        localStorage.removeItem("capacitor-session-token");
        // Redirect to home to trigger sign-in flow
        window.location.href = "/";
      }
      throw new SessionInvalidError(errorData.message);
    }

    throw new Error(errorData.error || errorData.message || `Request failed: ${response.status}`);
  }

  return response.json();
}
