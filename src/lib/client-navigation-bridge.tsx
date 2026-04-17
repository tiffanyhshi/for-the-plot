"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { registerClientNavigate } from "@/lib/client-navigation";

/**
 * Wires Next.js App Router into navigateFromClient for push notification taps and similar.
 */
export function ClientNavigationBridge() {
  const router = useRouter();
  useEffect(() => {
    registerClientNavigate((href) => {
      router.push(href);
    });
    return () => registerClientNavigate(null);
  }, [router]);
  return null;
}
