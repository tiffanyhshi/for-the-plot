"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getBoardPath } from "@/lib/bingo-config";

export function LastYearBoardBanner({ year }: { year: number }) {
  return (
    <div
      role="region"
      aria-label={`your ${year} card`}
      className="max-w-2xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#BC94AF] border-[3px] sm:border-[4px] border-ink rounded-[20px] p-4 sm:p-5 shadow-folk-card mb-6"
    >
      <h2 className="text-lg sm:text-xl font-black lowercase text-ink tracking-tight">
        looking for your {year} card?
      </h2>
      <Link
        href={getBoardPath(year)}
        className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-paper hover:brightness-105 active:scale-[0.98] text-ink font-black text-sm sm:text-base lowercase px-5 py-2.5 rounded-full border-[3px] border-ink shadow-folk-button transition-all"
      >
        take me back
        <ArrowRight className="w-4 h-4" strokeWidth={3} />
      </Link>
    </div>
  );
}
