"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { authFetch } from "@/lib/auth-fetch";

/** Only explicit `0` / `false` / `off` / `no` turns this off; everything else (including unset) sends diagnostics. */
function isDebugPushEnabled(): boolean {
  const raw = process.env.NEXT_PUBLIC_DEBUG_PUSH?.trim().toLowerCase() ?? "";
  if (raw === "0" || raw === "false" || raw === "off" || raw === "no") {
    return false;
  }
  return true;
}

const DEBUG_PUSH = isDebugPushEnabled();

function pushDiagnosticUrl(): string {
  if (typeof window === "undefined") {
    return "/api/v1/push/diagnostic";
  }
  return new URL("/api/v1/push/diagnostic", window.location.origin).href;
}

type PreModalAction =
  | "skipped_not_native"
  | "skipped_hook_disabled"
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
    pageOrigin: typeof window !== "undefined" ? window.location.origin : undefined,
  };

  void (async () => {
    try {
      await authFetch(pushDiagnosticUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      // best-effort only
    }
  })();
}

export interface UsePushPermissionOptions {
  /** When false, skips checks and hides the modal (e.g. logged out). */
  enabled?: boolean;
  /** From `useSession().status` — wait for session before treating user as logged out. */
  sessionStatus?: "loading" | "authenticated" | "unauthenticated";
}

/**
 * Push permission pre-prompt modal.
 *
 * When enabled and permission is still "prompt", opens on app load (native + signed-in).
 * Call `showModal()` for extra nudges (e.g. after first goal).
 */
export function usePushPermission(options?: UsePushPermissionOptions) {
  const enabled = options?.enabled ?? true;
  const sessionStatus = options?.sessionStatus ?? "authenticated";
  const [shouldShowModal, setShouldShowModal] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const loggedOutDiagnosticSent = useRef(false);

  const checkShouldShowModal = useCallback(async () => {
    const platform = Capacitor.getPlatform();
    const rawPrompt = localStorage.getItem("push-permission-prompted");

    try {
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
      if (sessionStatus === "loading") {
        if (!cancelled) {
          setIsChecking(false);
        }
        return;
      }

      if (!enabled) {
        setShouldShowModal(false);
        setIsChecking(false);
        if (
          DEBUG_PUSH &&
          !loggedOutDiagnosticSent.current &&
          sessionStatus === "unauthenticated"
        ) {
          loggedOutDiagnosticSent.current = true;
          if (!Capacitor.isNativePlatform()) {
            sendPushClientDiagnostic("skipped_hook_disabled", {
              platform: Capacitor.getPlatform(),
              native: false,
              pushPermissionPromptedRaw: localStorage.getItem("push-permission-prompted"),
              checkPermissionsReceive: null,
              checkPermissionsError: null,
            });
          } else {
            let osReceive: string | null = null;
            let permErr: string | null = null;
            try {
              const s = await PushNotifications.checkPermissions();
              osReceive = s.receive;
            } catch (e) {
              permErr = e instanceof Error ? e.message : "unknown";
            }
            sendPushClientDiagnostic("skipped_hook_disabled", {
              platform: Capacitor.getPlatform(),
              native: true,
              pushPermissionPromptedRaw: localStorage.getItem("push-permission-prompted"),
              checkPermissionsReceive: osReceive,
              checkPermissionsError: permErr,
            });
          }
        }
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
  }, [enabled, sessionStatus, checkShouldShowModal]);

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
