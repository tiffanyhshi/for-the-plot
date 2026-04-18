"use client";

import { useState, useEffect, useCallback } from "react";
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { getAuthHeaders } from "@/lib/auth-fetch";

/** Set in `.env.local`: `NEXT_PUBLIC_DEBUG_PUSH=1` — reports hook state to POST /api/v1/push/diagnostic (Vercel logs). */
const DEBUG_PUSH =
  process.env.NEXT_PUBLIC_DEBUG_PUSH === "1" || process.env.NEXT_PUBLIC_DEBUG_PUSH === "true";

type PreModalAction =
  | "skipped_not_native"
  | "suppressed_lstorage"
  | "suppressed_os_state"
  | "open_pre_prompt"
  | "error_during_check";

function sendPushClientDiagnostic(
  preModal: PreModalAction,
  data: {
    platform: string;
    native: boolean;
    pushPermissionPromptedRaw: string | null;
    checkPermissionsReceive: string | null;
    checkPermissionsError: string | null;
  },
) {
  if (!DEBUG_PUSH) {
    return;
  }

  const cap = typeof localStorage !== "undefined" ? localStorage.getItem("capacitor-session-token") : null;
  const payload = {
    preModal,
    ...data,
    hasCapacitorTokenInStorage: cap != null && cap.length > 0,
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 512) : undefined,
  };

  void (async () => {
    try {
      /** `fetch` (not `authFetch`) + no required auth: server still logs 200 even if the session is dead. */
      await fetch("/api/v1/push/diagnostic", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify(payload),
        credentials: "include",
      });
    } catch {
      // best-effort only
    }
  })();
}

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
    const platform = Capacitor.getPlatform();
    const rawPrompt = localStorage.getItem("push-permission-prompted");

    try {
      /** OS permission state: always read on native so server logs and UI logic match current iOS. */
      let osReceive: string | null = null;
      let permErr: string | null = null;
      try {
        const s = await PushNotifications.checkPermissions();
        osReceive = s.receive;
      } catch (e) {
        permErr = e instanceof Error ? e.message : "unknown";
        sendPushClientDiagnostic("error_during_check", {
          platform,
          native: true,
          pushPermissionPromptedRaw: rawPrompt,
          checkPermissionsReceive: null,
          checkPermissionsError: permErr,
        });
        return;
      }

      if (rawPrompt === "true") {
        sendPushClientDiagnostic("suppressed_lstorage", {
          platform,
          native: true,
          pushPermissionPromptedRaw: rawPrompt,
          checkPermissionsReceive: osReceive,
          checkPermissionsError: null,
        });
        return;
      }

      if (osReceive === "granted" || osReceive === "denied") {
        localStorage.setItem("push-permission-prompted", "true");
        sendPushClientDiagnostic("suppressed_os_state", {
          platform,
          native: true,
          pushPermissionPromptedRaw: rawPrompt,
          checkPermissionsReceive: osReceive,
          checkPermissionsError: null,
        });
        return;
      }

      setShouldShowModal(true);
      sendPushClientDiagnostic("open_pre_prompt", {
        platform,
        native: true,
        pushPermissionPromptedRaw: rawPrompt,
        checkPermissionsReceive: osReceive,
        checkPermissionsError: null,
      });
    } catch (e) {
      sendPushClientDiagnostic("error_during_check", {
        platform,
        native: true,
        pushPermissionPromptedRaw: rawPrompt,
        checkPermissionsReceive: null,
        checkPermissionsError: e instanceof Error ? e.message : "unknown",
      });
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
        if (!cancelled) {
          setIsChecking(false);
          sendPushClientDiagnostic("skipped_not_native", {
            platform: Capacitor.getPlatform(),
            native: false,
            pushPermissionPromptedRaw: localStorage.getItem("push-permission-prompted"),
            checkPermissionsReceive: null,
            checkPermissionsError: null,
          });
        }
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
