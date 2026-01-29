import { PushNotifications } from "@capacitor/push-notifications";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Capacitor } from "@capacitor/core";

export interface DailyReminderConfig {
  enabled: boolean;
  time: string; // Format: "HH:MM" (24-hour)
  title: string;
  body: string;
}

class PushNotificationService {
  private isInitialized = false;

  async initialize(): Promise<boolean> {
    if (this.isInitialized) return true;

    // Only initialize on native platforms
    if (!Capacitor.isNativePlatform()) {
      return false;
    }

    try {
      // Request permissions
      const permissionStatus = await PushNotifications.requestPermissions();

      if (permissionStatus.receive === "granted") {
        // Register for push notifications
        await PushNotifications.register();

        // Also request local notification permissions
        await LocalNotifications.requestPermissions();

        this.setupListeners();
        this.isInitialized = true;
        return true;
      } else {
        return false;
      }
    } catch {
      return false;
    }
  }

  private setupListeners() {
    // Handle registration - send token to backend
    PushNotifications.addListener("registration", async (token) => {
      try {
        await this.registerTokenWithBackend(token.value);
      } catch {
        // Failed to register token with backend - will retry on next app launch
      }
    });

    // Handle registration errors
    PushNotifications.addListener("registrationError", (_error) => {
      // Registration error occurred
    });

    // Handle push notifications received while app is in foreground
    PushNotifications.addListener("pushNotificationReceived", (_notification) => {
      // Push notification received - app is in foreground
      // Could show an in-app notification banner here
    });

    // Handle notification tapped - navigate to relevant screen
    PushNotifications.addListener("pushNotificationActionPerformed", (action) => {
      const data = action.notification.data;

      // Navigate based on notification type
      if (data?.feedItemId) {
        // Navigate to the feed item
        window.location.href = `/feed#${data.feedItemId}`;
      } else if (data?.progressUpdateId) {
        // Navigate to feed with the progress update
        window.location.href = `/feed#${data.progressUpdateId}`;
      }
    });
  }

  /**
   * Register the device token with the backend
   */
  private async registerTokenWithBackend(token: string): Promise<void> {
    const response = await fetch("/api/push/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ token }),
    });

    if (!response.ok) {
      throw new Error("Failed to register push token");
    }
  }

  /**
   * Unregister the device token from the backend (call on logout)
   */
  async unregisterToken(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;

    try {
      await fetch("/api/push/register", {
        method: "DELETE",
        credentials: "include",
      });
    } catch {
      // Failed to unregister token
    }
  }

  async scheduleDailyReminder(config: DailyReminderConfig): Promise<boolean> {
    if (!this.isInitialized) {
      const initialized = await this.initialize();
      if (!initialized) return false;
    }

    if (!config.enabled) {
      // Cancel existing reminders
      await this.cancelDailyReminder();
      return true;
    }

    try {
      // Cancel any existing daily reminder
      await this.cancelDailyReminder();

      // Parse the time
      const [hours, minutes] = config.time.split(":").map(Number);

      // Create notification schedule for today
      const now = new Date();
      const scheduledTime = new Date();
      scheduledTime.setHours(hours, minutes, 0, 0);

      // If the time has already passed today, schedule for tomorrow
      if (scheduledTime <= now) {
        scheduledTime.setDate(scheduledTime.getDate() + 1);
      }

      await LocalNotifications.schedule({
        notifications: [
          {
            title: config.title,
            body: config.body,
            id: 1, // Use consistent ID for daily reminder
            schedule: {
              at: scheduledTime,
              repeats: true,
              every: "day",
            },
            sound: "default",
            attachments: undefined,
            actionTypeId: "",
            extra: {
              type: "daily_reminder",
            },
          },
        ],
      });

      return true;
    } catch {
      return false;
    }
  }

  async cancelDailyReminder(): Promise<void> {
    try {
      // Cancel the daily reminder notification
      await LocalNotifications.cancel({
        notifications: [{ id: 1 }],
      });
    } catch {
      // Failed to cancel daily reminder
    }
  }

  async getPendingNotifications() {
    try {
      const result = await LocalNotifications.getPending();
      return result.notifications;
    } catch {
      return [];
    }
  }

  // Default reminder configurations
  getDefaultReminderConfig(): DailyReminderConfig {
    return {
      enabled: true,
      time: "20:00", // 8 PM
      title: "Daily Check-in 📊",
      body: "Time to submit your alignment and check in with friends!",
    };
  }

  // Alternative reminder messages
  getRandomReminderMessage(): { title: string; body: string } {
    const messages = [
      {
        title: "Daily Check-in 📊",
        body: "Time to submit your alignment and check in with friends!",
      },
      {
        title: "Streak Reminder ⚡",
        body: "Keep your streak alive! Submit today's alignment.",
      },
      {
        title: "Friend Check-in 👥",
        body: "See how you align with your friends today!",
      },
      {
        title: "Daily Alignment 🎯",
        body: "Where do you stand today? Submit your daily check-in.",
      },
    ];

    return messages[Math.floor(Math.random() * messages.length)];
  }
}

export const pushNotificationService = new PushNotificationService();
