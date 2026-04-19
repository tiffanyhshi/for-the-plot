"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useSession } from "next-auth/react";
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
  const { status } = useSession();
  const enabled = status === "authenticated";

  const { shouldShowModal, showModal, hideModal } = usePushPermission({
    enabled,
    sessionStatus: status,
  });

  return (
    <PushPermissionModalContext.Provider value={{ showPushModal: showModal }}>
      {children}
      <PushPermissionModal isOpen={shouldShowModal} onClose={hideModal} />
    </PushPermissionModalContext.Provider>
  );
}
