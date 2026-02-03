"use client";

import { useState } from "react";
import { Capacitor } from "@capacitor/core";
import { PushNotificationService } from "@/lib/services/push-notification.service";
import { Bell, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PushPermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Gentle pre-permission screen for push notifications
 * Shows BEFORE the iOS system prompt
 *
 * This modal explains why notifications are useful in friendly language,
 * and only triggers the system prompt when user explicitly taps "Enable"
 */
export function PushPermissionModal({ isOpen, onClose }: PushPermissionModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  // Only show on native platforms (iOS/Android)
  if (!Capacitor.isNativePlatform() || !isOpen) {
    return null;
  }

  const handleEnableNotifications = async () => {
    setIsLoading(true);

    try {
      // Request permission (this shows the iOS system prompt)
      const result = await PushNotificationService.requestPermission();

      if (result.granted) {
        console.log("[PushPermissionModal] Notifications enabled!");

        // Mark that user has been prompted (so we don't show this again)
        localStorage.setItem("push-permission-prompted", "true");

        onClose();
      } else if (result.status === "denied") {
        console.log("[PushPermissionModal] User denied permission");

        // Mark as prompted even if denied (don't show again)
        localStorage.setItem("push-permission-prompted", "true");

        onClose();
      }
    } catch (error) {
      console.error("[PushPermissionModal] Error enabling notifications:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMaybeLater = () => {
    // User dismissed without enabling
    // We'll show this again later (don't set the prompted flag)
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4">
      <div
        className="relative w-full max-w-md bg-paper border-[3px] border-ink rounded-[24px] shadow-folk-cell overflow-hidden"
        style={{
          boxShadow: "6px 6px 0px 0px rgba(18, 19, 19, 1)",
        }}
      >
        {/* Close button */}
        <button
          onClick={handleMaybeLater}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-ink/10 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" strokeWidth={3} />
        </button>

        {/* Content */}
        <div className="p-8 text-center">
          {/* Icon */}
          <div className="inline-flex items-center justify-center w-16 h-16 mb-6 bg-[#E54B01] rounded-full border-[3px] border-ink">
            <Bell className="w-8 h-8 text-paper" strokeWidth={3} />
          </div>

          {/* Heading */}
          <h2 className="font-black text-2xl text-ink mb-3 lowercase">stay in the loop?</h2>

          {/* Body copy - warm, friendly, human */}
          <p className="text-ink text-base leading-relaxed mb-2 lowercase">
            get gentle reminders when your friends complete goals, react to your updates, or mention
            you in a comment.
          </p>

          <p className="text-ink/70 text-sm leading-relaxed mb-8 lowercase">
            we&apos;ll only send you things you&apos;d actually want to see. no spam, ever.
          </p>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <Button
              onClick={handleEnableNotifications}
              disabled={isLoading}
              className="w-full text-paper font-black text-base uppercase px-6 py-5 rounded-full border-[3px] border-ink shadow-folk-button"
              style={{
                backgroundColor: "#E54B01",
              }}
            >
              {isLoading ? (
                <>enabling...</>
              ) : (
                <>
                  <Bell className="w-5 h-5 mr-2" strokeWidth={3} />
                  enable notifications
                </>
              )}
            </Button>

            <button
              onClick={handleMaybeLater}
              className="w-full text-ink/60 font-bold text-sm uppercase py-3 hover:text-ink transition-colors lowercase"
              disabled={isLoading}
            >
              maybe later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
