"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bell, BellOff, TestTube } from "lucide-react";
import { usePushNotifications } from "@/lib/hooks/use-push-notifications";
import { useState } from "react";

export function NotificationSettings() {
  const {
    hasPermission,
    isLoading,
    reminderConfig,
    enableReminders,
    setReminderTime,
    testNotification,
  } = usePushNotifications();

  const [isTestingNotification, setIsTestingNotification] = useState(false);

  const handleToggleReminders = async () => {
    await enableReminders(!reminderConfig.enabled);
  };

  const handleTimeChange = async (time: string) => {
    await setReminderTime(time);
  };

  const handleTestNotification = async () => {
    setIsTestingNotification(true);
    try {
      await testNotification();
      // Show a brief confirmation (you could add a toast here)
      setTimeout(() => setIsTestingNotification(false), 2000);
    } catch (error) {
      console.error("Failed to send test notification:", error);
      setIsTestingNotification(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
          Daily Reminders
        </label>
        <div className="text-sm text-slate-600 dark:text-slate-400">
          Loading notification settings...
        </div>
      </div>
    );
  }

  if (!hasPermission) {
    return (
      <div className="space-y-3">
        <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
          Daily Reminders
        </label>
        <div className="text-sm text-slate-600 dark:text-slate-400">
          Notifications not available on this platform or permission denied.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-slate-800 dark:text-slate-200">
        Daily Reminders
      </label>

      <div className="space-y-3">
        {/* Toggle Switch */}
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              Daily check-in reminders
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Get reminded to submit your alignment and check in with friends
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleReminders}
            className={`ml-3 ${
              reminderConfig.enabled
                ? "bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                : "border-slate-300 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {reminderConfig.enabled ? (
              <>
                <Bell className="w-4 h-4 mr-2" />
                Enabled
              </>
            ) : (
              <>
                <BellOff className="w-4 h-4 mr-2" />
                Disabled
              </>
            )}
          </Button>
        </div>

        {/* Time Picker - only show if enabled */}
        {reminderConfig.enabled && (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Reminder Time
            </label>
            <div className="flex items-center gap-3">
              <Input
                type="time"
                value={reminderConfig.time}
                onChange={(e) => handleTimeChange(e.target.value)}
                className="w-32 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-600"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={handleTestNotification}
                disabled={isTestingNotification}
                className="text-xs border-slate-300 dark:border-slate-600"
              >
                {isTestingNotification ? (
                  "Sending..."
                ) : (
                  <>
                    <TestTube className="w-3 h-3 mr-1" />
                    Test
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
