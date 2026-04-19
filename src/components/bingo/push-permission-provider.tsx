"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useAuth } from "@/lib/hooks/use-auth";
import { usePushPermission } from "@/lib/hooks/use-push-permission";
import { PushPermissionModal } from "@/components/bingo/push-permission-modal";

type PushPermissionModalContextValue = {
  showPushModal: () => void;
};

const PushPermissionModalContext = createContext<PushPermissionModalContextValue | null>(null);

export function usePushPermissionModal(): PushPermissionModalContextValue {
  const ctx = useContext(PushPermissionModalContext);
  if (!ctx) {
    throw new Error("usePushPermissionModal must be used within PushPermissionProvider");
  }
  return ctx;
}

/**
 * Single place for push pre-permission UI: on-open when signed in + still "prompt",
 * plus `showPushModal()` for extra nudges (e.g. first goal on your-bingo).
 */
export function PushPermissionProvider({ children }: { children: ReactNode }) {
  /**
   * Must match how the rest of the app knows you're signed in. On Capacitor,
   * `useSession()` often stays unauthenticated while `localStorage` has a valid
   * session — that wrongly sent `skipped_hook_disabled` and skipped the pre-prompt.
   */
  const { isAuthenticated, isLoading } = useAuth();
  const sessionStatus = isLoading
    ? "loading"
    : isAuthenticated
      ? "authenticated"
      : "unauthenticated";
  const enabled = isAuthenticated;

  const { shouldShowModal, showModal, hideModal } = usePushPermission({
    enabled,
    sessionStatus,
  });

  return (
    <PushPermissionModalContext.Provider value={{ showPushModal: showModal }}>
      {children}
      <PushPermissionModal isOpen={shouldShowModal} onClose={hideModal} />
    </PushPermissionModalContext.Provider>
  );
}
