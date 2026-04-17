"use client";

import { useState, useEffect, useCallback } from "react";
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";

export interface UsePushPermissionOptions {
  /** When false, skips checks and hides the modal (e.g. logged out). */
  enabled?: boolean;
}

/**
 * Push permission pre-prompt modal.
 *
 * When enabled and permission is still "prompt", opens on app load (native + signed-in).
 * Call `showModal()` for extra nudges (e.g. after first goal).
 */
export function usePushPermission(options?: UsePushPermissionOptions) {
  const enabled = options?.enabled ?? true;
  const [shouldShowModal, setShouldShowModal] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  const checkShouldShowModal = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) {
      setIsChecking(false);
      return;
    }

    try {
      const hasBeenPrompted = localStorage.getItem("push-permission-prompted");
      if (hasBeenPrompted === "true") {
        return;
      }

      const status = await PushNotifications.checkPermissions();

      if (status.receive === "granted" || status.receive === "denied") {
        localStorage.setItem("push-permission-prompted", "true");
        return;
      }

      // Still "prompt" — show pre-permission UI on open
      setShouldShowModal(true);
    } catch {
      // Non-critical; avoid client-side logging
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!enabled) {
        setShouldShowModal(false);
        setIsChecking(false);
        return;
      }

      setIsChecking(true);
      if (!Capacitor.isNativePlatform()) {
        if (!cancelled) setIsChecking(false);
        return;
      }

      await checkShouldShowModal();
      if (cancelled) return;
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [enabled, checkShouldShowModal]);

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
