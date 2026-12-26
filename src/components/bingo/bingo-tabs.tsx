"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePrefetchBingoRoutes } from "@/components/bingo/use-prefetch-bingo-routes";

export function BingoTabs() {
  const pathname = usePathname();
  const { prefetchFeedRoute, prefetchYourCardRoute } = usePrefetchBingoRoutes();

  const isYourCard = pathname.startsWith("/your-bingo");
  const isFeed = pathname === "/feed";

  return (
    <div className="flex justify-center gap-2 sm:gap-4 mb-6 md:mb-8">
      <Link
        href="/feed"
        prefetch
        onMouseEnter={prefetchFeedRoute}
        onFocus={prefetchFeedRoute}
        className={`
          px-4 sm:px-6 py-2 sm:py-3 
          font-black uppercase text-sm sm:text-base md:text-lg
          border-[3px] border-ink rounded-[12px] sm:rounded-[16px]
          transition-all duration-150
          ${
            isFeed
              ? "bg-[#E54B01] text-paper shadow-folk-button"
              : "bg-paper text-ink hover:bg-[#E54B01]/10"
          }
        `}
      >
        your feed
      </Link>

      <Link
        href={isYourCard ? pathname : "/your-bingo"}
        prefetch
        onMouseEnter={prefetchYourCardRoute}
        onFocus={prefetchYourCardRoute}
        className={`
          px-4 sm:px-6 py-2 sm:py-3 
          font-black uppercase text-sm sm:text-base md:text-lg
          border-[3px] border-ink rounded-[12px] sm:rounded-[16px]
          transition-all duration-150
          ${
            isYourCard
              ? "bg-[#E54B01] text-paper shadow-folk-button"
              : "bg-paper text-ink hover:bg-[#E54B01]/10"
          }
        `}
      >
        your card
      </Link>
    </div>
  );
}
