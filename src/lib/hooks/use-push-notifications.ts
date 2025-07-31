import { useState, useEffect } from "react";
import {
  pushNotificationService,
  DailyReminderConfig,
} from "../services/push-notifications.service";

export const usePushNotifications = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [reminderConfig, setReminderConfig] = useState<DailyReminderConfig>(
    pushNotificationService.getDefaultReminderConfig(),
  );

  useEffect(() => {
    initializeNotifications();
  }, []);

  const initializeNotifications = async () => {
    setIsLoading(true);
    try {
      const initialized = await pushNotificationService.initialize();
      setIsInitialized(initialized);
      setHasPermission(initialized);

      // Load saved reminder config from localStorage
      const savedConfig = localStorage.getItem("dailyReminderConfig");
      if (savedConfig) {
        const config = JSON.parse(savedConfig);
        setReminderConfig(config);

        // Schedule the reminder if enabled
        if (config.enabled && initialized) {
          await pushNotificationService.scheduleDailyReminder(config);
        }
      }
    } catch (error) {
      console.error("Failed to initialize notifications:", error);
      setIsInitialized(false);
      setHasPermission(false);
    } finally {
      setIsLoading(false);
    }
  };

  const updateReminderConfig = async (
    newConfig: Partial<DailyReminderConfig>,
  ) => {
    const updatedConfig = { ...reminderConfig, ...newConfig };
    setReminderConfig(updatedConfig);

    // Save to localStorage
    localStorage.setItem("dailyReminderConfig", JSON.stringify(updatedConfig));

    // Update the scheduled notification
    if (isInitialized) {
      await pushNotificationService.scheduleDailyReminder(updatedConfig);
    }
  };

  const enableReminders = async (enabled: boolean) => {
    await updateReminderConfig({ enabled });
  };

  const setReminderTime = async (time: string) => {
    await updateReminderConfig({ time });
  };

  const setReminderMessage = async (title: string, body: string) => {
    await updateReminderConfig({ title, body });
  };

  const getRandomMessage = () => {
    return pushNotificationService.getRandomReminderMessage();
  };

  const testNotification = async () => {
    if (!isInitialized) return false;

    const randomMessage = getRandomMessage();
    const testConfig: DailyReminderConfig = {
      ...reminderConfig,
      title: randomMessage.title,
      body: randomMessage.body,
      time: new Date(Date.now() + 5000).toTimeString().slice(0, 5), // 5 seconds from now
    };

    return await pushNotificationService.scheduleDailyReminder(testConfig);
  };

  return {
    isInitialized,
    hasPermission,
    isLoading,
    reminderConfig,
    enableReminders,
    setReminderTime,
    setReminderMessage,
    updateReminderConfig,
    getRandomMessage,
    testNotification,
    initializeNotifications,
  };
};
