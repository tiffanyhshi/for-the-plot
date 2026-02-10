import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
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
 * Handles API response and checks for USER_NOT_FOUND error.
 * If detected, clears the local session and throws SessionInvalidError.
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

    // Check for USER_NOT_FOUND error - user needs to re-authenticate
    if (errorData.code === "USER_NOT_FOUND") {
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
