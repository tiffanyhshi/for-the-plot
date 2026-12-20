"use client";

import Link from "next/link";
import { Sparkles, X, ArrowRight } from "lucide-react";

interface NewYearBoardBannerProps {
  activeYear: number;
  hasPreviousBoards?: boolean;
  onDismiss: () => void;
  onStartSetup?: () => void;
  ctaHref?: string;
}

export function NewYearBoardBanner({
  activeYear,
  hasPreviousBoards = false,
  onDismiss,
  onStartSetup,
  ctaHref = "/your-bingo?setup=2027",
}: NewYearBoardBannerProps) {
  return (
    <div
      role="region"
      aria-label={`${activeYear} bingo board invite`}
      className="relative bg-[#F4B83F] border-[3px] sm:border-[4px] border-ink rounded-[20px] p-4 sm:p-5 pr-14 shadow-folk-card mb-6"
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

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 bg-paper border-[2px] border-ink rounded-full px-3 py-1">
            <Sparkles className="w-3.5 h-3.5 text-[#E54B01]" strokeWidth={3} />
            <span className="text-xs font-black lowercase text-ink">{activeYear} is here</span>
          </div>

          <h2 className="text-lg sm:text-xl font-black lowercase text-ink tracking-tight">
            ready to fill out your {activeYear} bingo board?
          </h2>

          <p className="text-sm font-bold lowercase text-ink/80 leading-snug">
            {hasPreviousBoards
              ? `your earlier boards are saved safely in previous boards. add your first ${activeYear} goal to get the plot rolling.`
              : `blank squares, fresh plot. drop in your first ${activeYear} goal whenever you’re ready.`}
          </p>
        </div>

        <div className="flex-shrink-0">
          {onStartSetup ? (
            <button
              type="button"
              onClick={onStartSetup}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#E54B01] hover:brightness-110 active:scale-[0.98] text-paper font-black text-sm sm:text-base lowercase px-5 py-2.5 rounded-full border-[3px] border-ink shadow-folk-button transition-all cursor-pointer"
            >
              fill out {activeYear} board
              <ArrowRight className="w-4 h-4" strokeWidth={3} />
            </button>
          ) : (
            <Link
              href={ctaHref}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#E54B01] hover:brightness-110 active:scale-[0.98] text-paper font-black text-sm sm:text-base lowercase px-5 py-2.5 rounded-full border-[3px] border-ink shadow-folk-button transition-all"
            >
              fill out {activeYear} board
              <ArrowRight className="w-4 h-4" strokeWidth={3} />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
