"use client";

import { useState, useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { X, Download } from "lucide-react";

/**
 * App Store announcement banner
 * Shows only on web (not Capacitor) to promote iOS app
 */
export function AppStoreBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Only show on web (not native app)
    if (Capacitor.isNativePlatform()) {
      return;
    }

    // Check if user has dismissed the banner
    const dismissed = localStorage.getItem("app-store-banner-dismissed");
    if (!dismissed) {
      setIsVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem("app-store-banner-dismissed", "true");
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div className="fixed top-0 left-0 right-0 z-40 bg-[#E54B01] border-b-[3px] border-ink shadow-md">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-center gap-4 relative">
        {/* Message - centered */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Download className="w-5 h-5 text-paper flex-shrink-0" strokeWidth={3} />
          <p className="text-paper font-bold text-sm sm:text-base lowercase">
            <span className="hidden sm:inline">now available on the app store! </span>
            <span className="sm:hidden">on the app store! </span>
            <a
              href="https://apps.apple.com/us/app/your-2026-bingo-card/id6749648868"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-paper/90 transition-colors"
            >
              download now →
            </a>
          </p>
        </div>

        {/* Dismiss button - absolute positioned */}
        <button
          onClick={handleDismiss}
          className="absolute right-4 p-1 rounded-full hover:bg-ink/20 transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-5 h-5 text-paper" strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}
