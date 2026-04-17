/**
 * Push Notification Service (Client-Side)
 *
 * Handles iOS push notification registration, permission requests,
 * and notification tap handling using Capacitor Push Notifications plugin.
 */

import { PushNotifications, Token, ActionPerformed } from "@capacitor/push-notifications";
import { Capacitor } from "@capacitor/core";
import { toast } from "sonner";
import { authFetch } from "@/lib/auth-fetch";
import { navigateFromClient } from "@/lib/client-navigation";

export class PushNotificationService {
  private static isRegistered = false;
  /** Avoid stacking Capacitor listeners when the JS bundle reloads but native state persists. */
  private static listenersAttached = false;
  private static permissionRequestInFlight: Promise<{
    granted: boolean;
    status: string;
  }> | null = null;

  /**
   * Request push notification permission (shows iOS system prompt)
   * Call this AFTER showing your custom pre-permission screen
   */
  static async requestPermission(): Promise<{ granted: boolean; status: string }> {
    if (!Capacitor.isNativePlatform()) {
      return { granted: false, status: "not-native" };
    }

    if (!this.permissionRequestInFlight) {
      this.permissionRequestInFlight = this.runRequestPermission().finally(() => {
        this.permissionRequestInFlight = null;
      });
    }
    return this.permissionRequestInFlight;
  }

  private static async runRequestPermission(): Promise<{ granted: boolean; status: string }> {
    if (this.isRegistered) {
      return { granted: true, status: "already-registered" };
    }

    try {
      // Check current permission status first
      const currentStatus = await PushNotifications.checkPermissions();

      // If already granted, just register
      if (currentStatus.receive === "granted") {
        await PushNotifications.register();
        this.setupListeners();
        this.isRegistered = true;
        return { granted: true, status: "granted" };
      }

      // If already denied, don't prompt again
      if (currentStatus.receive === "denied") {
        return { granted: false, status: "denied" };
      }

      // Request permission (shows iOS system prompt)
      // This triggers UNUserNotificationCenter.requestAuthorization()
      const permissionResult = await PushNotifications.requestPermissions();

      if (permissionResult.receive === "granted") {
        // Register with Apple Push Notification service (APNs)
        await PushNotifications.register();

        // Set up listeners for registration and notification events
        this.setupListeners();

        this.isRegistered = true;
        return { granted: true, status: "granted" };
      }

      return { granted: false, status: "denied" };
    } catch {
      return { granted: false, status: "error" };
    }
  }

  /**
   * Set up event listeners for push notification events
   */
  private static setupListeners(): void {
    if (this.listenersAttached) {
      return;
    }
    this.listenersAttached = true;

    // Called when APNs registration succeeds and returns a device token
    PushNotifications.addListener("registration", async (token: Token) => {
      try {
        await this.registerTokenWithBackend(token.value);
      } catch {
        // Non-critical; no client console logging
      }
    });

    PushNotifications.addListener("registrationError", (detail) => {
      const message =
        detail && typeof detail === "object" && "error" in detail
          ? String((detail as { error: string }).error)
          : "unknown error";
      if (process.env.NODE_ENV === "development") {
        toast.error("push registration failed", { description: message });
      }
    });

    PushNotifications.addListener("pushNotificationReceived", () => {
      // Optionally show an in-app notification or update badge
    });

    PushNotifications.addListener("pushNotificationActionPerformed", (action: ActionPerformed) => {
      this.handleNotificationTap(action);
    });
  }

  /**
   * Send the device token to the backend for storage
   */
  private static async registerTokenWithBackend(token: string): Promise<void> {
    try {
      const response = await authFetch("/api/v1/push/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token }),
      });

      if (!response.ok) {
        throw new Error(`Failed to register token: ${response.statusText}`);
      }
    } catch (error) {
      throw error;
    }
  }

  /**
   * Legacy server payloads nested custom keys under `data`; current payloads use siblings of `aps`.
   */
  private static extractTapPayload(
    raw: Record<string, unknown> | undefined,
  ): Record<string, unknown> | undefined {
    if (!raw) return undefined;
    const inner = raw.data;
    if (
      inner &&
      typeof inner === "object" &&
      !Array.isArray(inner) &&
      typeof raw.type === "undefined" &&
      typeof (inner as Record<string, unknown>).type === "string"
    ) {
      return inner as Record<string, unknown>;
    }
    return raw;
  }

  /**
   * Handle notification tap - navigate to the relevant screen
   */
  private static handleNotificationTap(action: ActionPerformed): void {
    const raw = action.notification.data as Record<string, unknown> | undefined;
    const data = this.extractTapPayload(raw);

    // Track that notification was opened (fire and forget)
    const notificationId = data?.notificationId;
    if (typeof notificationId === "string" && notificationId.length > 0) {
      this.trackNotificationOpen(notificationId);
    }

    if (!data) {
      navigateFromClient("/feed");
      return;
    }

    // Navigate based on notification type
    const { type, feedItemId } = data;

    let targetUrl = "/feed"; // Default

    switch (type) {
      case "COMMENT_RECEIVED":
      case "REACTION_RECEIVED":
        // Navigate to feed (feed items auto-scroll to the relevant item on mount if passed via URL)
        targetUrl = `/feed?highlight=${feedItemId}`;
        break;

      case "MENTION":
        // Navigate to feed and highlight the comment
        targetUrl = `/feed?highlight=${feedItemId}`;
        break;

      case "FRIEND_REQUEST":
        // Navigate to bingo page (notifications modal will show friend requests)
        targetUrl = "/your-bingo?showNotifications=true";
        break;

      default:
        // Navigate to feed as fallback
        targetUrl = "/feed";
    }

    navigateFromClient(targetUrl);
  }

  /**
   * Track that a notification was opened
   */
  private static async trackNotificationOpen(notificationId: string): Promise<void> {
    try {
      await authFetch("/api/v1/push/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId, action: "opened" }),
      });
    } catch {
      // Non-critical, don't block navigation
    }
  }

  /**
   * Unregister push notifications (e.g., on logout)
   */
  static async unregister(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    try {
      // Unregister from backend first
      await authFetch("/api/v1/push/unregister", {
        method: "POST",
      });

      // Remove all listeners
      await PushNotifications.removeAllListeners();

      this.isRegistered = false;
      this.listenersAttached = false;
    } catch {
      // Non-critical
    }
  }

  /**
   * Check current notification permission status
   */
  static async checkPermissions(): Promise<string> {
    if (!Capacitor.isNativePlatform()) {
      return "not-native";
    }

    const result = await PushNotifications.checkPermissions();
    return result.receive;
  }
}
