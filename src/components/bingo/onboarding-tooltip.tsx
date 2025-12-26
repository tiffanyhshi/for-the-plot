"use client";

import { useState, useEffect } from "react";
import { X, Sparkles } from "lucide-react";

interface OnboardingTooltipProps {
  show: boolean;
  onDismiss: () => void;
  title: string;
  message: string;
  delay?: number; // Delay before showing (ms)
}

export function OnboardingTooltip({
  show,
  onDismiss,
  title,
  message,
  delay = 1000,
}: OnboardingTooltipProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, delay);
      return () => clearTimeout(timer);
    } else {
      setIsVisible(false);
    }
  }, [show, delay]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/70 animate-fade-in">
      <div className="bg-paper border-[4px] border-ink rounded-[24px] p-6 sm:p-8 max-w-md shadow-folk-modal relative">
        {/* Dismiss button */}
        <button
          onClick={onDismiss}
          className="absolute top-4 right-4 p-2 hover:bg-ink/10 rounded-full transition-colors"
        >
          <X className="w-5 h-5 text-ink" strokeWidth={3} />
        </button>

        {/* Sparkle decoration */}
        <div className="flex justify-center mb-4">
          <Sparkles className="w-12 h-12 text-[#F4B83F]" strokeWidth={2.5} />
        </div>

        {/* Content */}
        <h3 className="text-xl sm:text-2xl font-black uppercase text-ink text-center mb-3">
          {title}
        </h3>
        <p className="text-sm sm:text-base font-bold lowercase text-ink/80 text-center mb-6">
          {message}
        </p>

        {/* Got it button */}
        <button
          onClick={onDismiss}
          className="w-full bg-[#F4B83F] hover:bg-[#FBBC47] text-ink font-black text-base uppercase rounded-[18px] py-3 border-[3px] border-ink shadow-folk-button transition-all hover:scale-105"
        >
          got it!
        </button>
      </div>
    </div>
  );
}
