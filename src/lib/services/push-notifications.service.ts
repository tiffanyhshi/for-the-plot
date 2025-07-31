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
      console.log("Push notifications not available on web platform");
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
        console.log("Push notification permission denied");
        return false;
      }
    } catch (error) {
      console.error("Failed to initialize push notifications:", error);
      return false;
    }
  }

  private setupListeners() {
    // Handle registration
    PushNotifications.addListener("registration", (token) => {
      console.log("Push registration success, token: " + token.value);
      // Here you could send the token to your backend if needed
    });

    // Handle registration errors
    PushNotifications.addListener("registrationError", (error) => {
      console.error("Error on registration: " + JSON.stringify(error));
    });

    // Handle push notifications received
    PushNotifications.addListener(
      "pushNotificationReceived",
      (notification) => {
        console.log("Push received: " + JSON.stringify(notification));
      },
    );

    // Handle notification tapped
    PushNotifications.addListener(
      "pushNotificationActionPerformed",
      (notification) => {
        console.log("Push action performed: " + JSON.stringify(notification));
        // Here you could navigate to the app or specific screen
      },
    );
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

      console.log(`Daily reminder scheduled for ${config.time}`);
      return true;
    } catch (error) {
      console.error("Failed to schedule daily reminder:", error);
      return false;
    }
  }

  async cancelDailyReminder(): Promise<void> {
    try {
      // Cancel the daily reminder notification
      await LocalNotifications.cancel({
        notifications: [{ id: 1 }],
      });
    } catch (error) {
      console.error("Failed to cancel daily reminder:", error);
    }
  }

  async getPendingNotifications() {
    try {
      const result = await LocalNotifications.getPending();
      return result.notifications;
    } catch (error) {
      console.error("Failed to get pending notifications:", error);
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
