"use client";

import { useState, useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";

/**
 * Hook to manage push notification permission modal
 *
 * Shows a gentle pre-permission screen at appropriate times:
 * - After completing first goal
 * - After adding first friend
 *
 * Only shows if:
 * - On native platform (iOS/Android)
 * - User hasn't been prompted before
 * - Permission not already granted/denied
 */
export function usePushPermission() {
  const [shouldShowModal, setShouldShowModal] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    checkShouldShowModal();
  }, []);

  const checkShouldShowModal = async () => {
    // Only on native platforms
    if (!Capacitor.isNativePlatform()) {
      setIsChecking(false);
      return;
    }

    try {
      // Check if user has already been prompted
      const hasBeenPrompted = localStorage.getItem("push-permission-prompted");
      if (hasBeenPrompted === "true") {
        setIsChecking(false);
        return;
      }

      // Check current permission status
      const status = await PushNotifications.checkPermissions();

      // If permission is already granted or denied, don't show modal
      if (status.receive === "granted" || status.receive === "denied") {
        localStorage.setItem("push-permission-prompted", "true");
        setIsChecking(false);
        return;
      }

      // Permission is "prompt" - we can show the modal
      setIsChecking(false);
    } catch (error) {
      console.error("[usePushPermission] Error checking permission:", error);
      setIsChecking(false);
    }
  };

  const showModal = () => {
    if (!isChecking && Capacitor.isNativePlatform()) {
      setShouldShowModal(true);
    }
  };

  const hideModal = () => {
    setShouldShowModal(false);
  };

  return {
    shouldShowModal,
    showModal,
    hideModal,
    isChecking,
  };
}
