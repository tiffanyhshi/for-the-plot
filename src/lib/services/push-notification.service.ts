/**
 * Push Notification Service (Client-Side)
 *
 * Handles iOS push notification registration, permission requests,
 * and notification tap handling using Capacitor Push Notifications plugin.
 */

import { PushNotifications, Token, ActionPerformed } from "@capacitor/push-notifications";
import { Capacitor } from "@capacitor/core";

export class PushNotificationService {
  private static isRegistered = false;

  /**
   * Request push notification permission (shows iOS system prompt)
   * Call this AFTER showing your custom pre-permission screen
   */
  static async requestPermission(): Promise<{ granted: boolean; status: string }> {
    // Only run on native platforms (iOS/Android)
    if (!Capacitor.isNativePlatform()) {
      console.log("[Push] Not a native platform, skipping push notification setup");
      return { granted: false, status: "not-native" };
    }

    if (this.isRegistered) {
      console.log("[Push] Already registered");
      return { granted: true, status: "already-registered" };
    }

    try {
      // Check current permission status first
      const currentStatus = await PushNotifications.checkPermissions();

      // If already granted, just register
      if (currentStatus.receive === "granted") {
        console.log("[Push] Permission already granted, registering...");
        await PushNotifications.register();
        this.setupListeners();
        this.isRegistered = true;
        return { granted: true, status: "granted" };
      }

      // If already denied, don't prompt again
      if (currentStatus.receive === "denied") {
        console.log("[Push] Permission previously denied");
        return { granted: false, status: "denied" };
      }

      // Request permission (shows iOS system prompt)
      // This triggers UNUserNotificationCenter.requestAuthorization()
      const permissionResult = await PushNotifications.requestPermissions();

      if (permissionResult.receive === "granted") {
        console.log("[Push] Permission granted!");

        // Register with Apple Push Notification service (APNs)
        await PushNotifications.register();

        // Set up listeners for registration and notification events
        this.setupListeners();

        this.isRegistered = true;
        return { granted: true, status: "granted" };
      } else {
        console.log("[Push] Permission denied by user");
        return { granted: false, status: "denied" };
      }
    } catch (error) {
      console.error("[Push] Error requesting permission:", error);
      return { granted: false, status: "error" };
    }
  }

  /**
   * Set up event listeners for push notification events
   */
  private static setupListeners(): void {
    // Called when APNs registration succeeds and returns a device token
    PushNotifications.addListener("registration", async (token: Token) => {
      console.log("[Push] Registration success, token:", token.value);

      try {
        // Send token to backend for storage
        await this.registerTokenWithBackend(token.value);
      } catch (error) {
        console.error("[Push] Error sending token to backend:", error);
      }
    });

    // Called when registration fails
    PushNotifications.addListener("registrationError", (error: unknown) => {
      console.error("[Push] Registration error:", error);
    });

    // Called when a notification is received while app is in foreground
    PushNotifications.addListener("pushNotificationReceived", (notification) => {
      console.log("[Push] Notification received (foreground):", notification);
      // Optionally show an in-app notification or update badge
    });

    // Called when user taps on a notification
    PushNotifications.addListener("pushNotificationActionPerformed", (action: ActionPerformed) => {
      console.log("[Push] Notification tapped:", action);
      this.handleNotificationTap(action);
    });
  }

  /**
   * Send the device token to the backend for storage
   */
  private static async registerTokenWithBackend(token: string): Promise<void> {
    try {
      const response = await fetch("/api/v1/push/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token }),
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`Failed to register token: ${response.statusText}`);
      }

      console.log("[Push] Token registered with backend successfully");
    } catch (error) {
      console.error("[Push] Error registering token with backend:", error);
      throw error;
    }
  }

  /**
   * Handle notification tap - navigate to the relevant screen
   */
  private static handleNotificationTap(action: ActionPerformed): void {
    const data = action.notification.data;

    // Track that notification was opened (fire and forget)
    if (data?.notificationId) {
      this.trackNotificationOpen(data.notificationId as string);
    }

    if (!data) {
      // Default to feed page
      if (typeof window !== "undefined") {
        window.location.href = "/feed";
      }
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

    if (typeof window !== "undefined") {
      window.location.href = targetUrl;
    }
  }

  /**
   * Track that a notification was opened
   */
  private static async trackNotificationOpen(notificationId: string): Promise<void> {
    try {
      await fetch("/api/v1/push/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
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
      await fetch("/api/v1/push/unregister", {
        method: "POST",
        credentials: "include",
      });

      // Remove all listeners
      await PushNotifications.removeAllListeners();

      this.isRegistered = false;

      console.log("[Push] Unregistered successfully");
    } catch (error) {
      console.error("[Push] Error unregistering:", error);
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
