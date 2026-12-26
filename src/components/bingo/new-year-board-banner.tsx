"use client";

import { Sparkles, X, ArrowRight } from "lucide-react";

interface NewYearBoardBannerProps {
  activeYear: number;
  onDismiss: () => void;
  onStart: () => void;
  isStarting?: boolean;
}

export function NewYearBoardBanner({
  activeYear,
  onDismiss,
  onStart,
  isStarting = false,
}: NewYearBoardBannerProps) {
  return (
    <div
      role="region"
      aria-label={`${activeYear} bingo board invite`}
      className="relative max-w-2xl mx-auto bg-[#F4B83F] border-[3px] sm:border-[4px] border-ink rounded-[20px] p-4 sm:p-5 shadow-folk-card mb-6"
    >
      {/* Dismiss button - 44x44 minimum mobile tap target */}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="dismiss banner"
        className="absolute top-2.5 right-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-ink/10 active:bg-ink/15 transition-colors"
      >
        <X className="w-5 h-5 text-ink" strokeWidth={3} />
      </button>

      <div className="grid gap-y-1.5 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-x-4">
        <div className="justify-self-start sm:col-span-2 inline-flex items-center gap-1.5 bg-paper border-[2px] border-ink rounded-full px-3 py-1">
          <Sparkles className="w-3.5 h-3.5 text-[#E54B01]" strokeWidth={3} />
          <span className="text-xs font-black lowercase text-ink">{activeYear} is here</span>
        </div>

        <h2 className="text-lg sm:text-xl font-black lowercase text-ink tracking-tight">
          ready to get started on {activeYear}?
        </h2>

        {/* Full width under the title and button on wider screens */}
        <p className="text-sm font-bold lowercase text-ink/80 leading-snug sm:col-span-2 sm:row-start-3">
          add your first {activeYear} goal to get the plot rolling for the new year.
        </p>

        <button
          type="button"
          onClick={onStart}
          disabled={isStarting}
          className="mt-2.5 sm:mt-0 sm:col-start-2 sm:row-start-2 w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#E54B01] hover:brightness-110 active:scale-[0.98] text-paper font-black text-sm sm:text-base lowercase px-5 py-2.5 rounded-full border-[3px] border-ink shadow-folk-button transition-all cursor-pointer disabled:opacity-60"
        >
          fill out {activeYear} board
          <ArrowRight className="w-4 h-4" strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}
