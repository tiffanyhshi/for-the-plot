function BingoCellSkeleton() {
  return (
    <div
      className="aspect-square rounded-[10px] sm:rounded-xl border-[2px] sm:border-[3px] border-ink/20 bg-ink/[0.06] animate-pulse"
      aria-hidden
    />
  );
}

export default function YourBingoLoading() {
  return (
    <div className="min-h-screen bg-ink relative overflow-hidden">
      <div className="container mx-auto px-3 sm:px-4 pt-20 pb-6 md:py-12 max-w-6xl relative z-10">
        {/* Poster frame — matches your-bingo outer card */}
        <div className="bg-paper rounded-[20px] sm:rounded-[28px] p-4 sm:p-8 md:p-12 lg:p-16 border-[3px] sm:border-[4px] border-ink/25 shadow-folk-card">
          {/* BingoPageHeader — title row + squiggle + username row */}
          <div className="mb-6 md:mb-8 text-center space-y-4 md:space-y-6">
            <div className="flex items-center justify-center gap-2 sm:gap-4">
              <div className="h-10 sm:h-14 md:h-16 lg:h-20 w-[min(85%,280px)] rounded-xl bg-ink/[0.07] animate-pulse" />
              <div className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 rounded-lg bg-ink/[0.06] animate-pulse flex-shrink-0" />
            </div>
            <div className="flex justify-center">
              <div className="h-1.5 w-[120px] sm:w-[160px] rounded-full bg-[#BC94AF]/30 animate-pulse" />
            </div>
            <div className="flex items-center justify-center gap-3 px-2">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-[2px] sm:border-[3px] border-ink/25 bg-ink/[0.06] animate-pulse flex-shrink-0" />
              <div className="h-3 sm:h-4 w-40 sm:w-48 rounded-md bg-ink/[0.06] animate-pulse" />
            </div>
          </div>

          {/* BingoTabs */}
          <div className="flex justify-center gap-2 sm:gap-4 mb-6 md:mb-8">
            <div className="h-10 sm:h-12 w-[9.5rem] sm:w-[11rem] rounded-[12px] sm:rounded-[16px] border-[3px] border-ink/30 bg-ink/[0.05] animate-pulse" />
            <div className="h-10 sm:h-12 w-[9.5rem] sm:w-[11rem] rounded-[12px] sm:rounded-[16px] border-[3px] border-ink/30 bg-ink/[0.05] animate-pulse" />
          </div>

          {/* BingoInstructions block */}
          <div className="mt-4 sm:mt-6 max-w-2xl mx-auto border-[3px] border-ink/25 rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 md:p-8 bg-paper/80">
            <div className="h-7 sm:h-8 md:h-9 w-48 mx-auto rounded-lg bg-ink/[0.07] animate-pulse mb-4 sm:mb-5" />
            <div className="space-y-2 sm:space-y-3">
              <div className="h-4 sm:h-5 w-full rounded-md bg-ink/[0.06] animate-pulse" />
              <div className="h-4 sm:h-5 w-[92%] rounded-md bg-ink/[0.06] animate-pulse" />
              <div className="h-4 sm:h-5 w-[78%] rounded-md bg-ink/[0.06] animate-pulse" />
            </div>
          </div>

          {/* Section title — "2026 Bingo" */}
          <div className="mt-6 sm:mt-8">
            <div className="h-7 sm:h-8 w-40 mx-auto rounded-lg bg-ink/[0.08] animate-pulse mb-2" />

            {/* BingoGrid wrapper — max-w-3xl, padding, border, rounded */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 md:gap-3 w-full max-w-3xl mx-auto p-4 sm:p-6 md:p-8 lg:p-10 bg-paper/90 border-[3px] sm:border-[4px] border-ink/25 rounded-[18px] sm:rounded-[24px] md:rounded-[28px]">
              {Array.from({ length: 25 }).map((_, i) => (
                <BingoCellSkeleton key={i} />
              ))}
            </div>

            {/* Stats line under grid */}
            <div className="text-center mt-6 space-y-2">
              <div className="h-4 sm:h-5 w-56 mx-auto rounded-md bg-ink/[0.06] animate-pulse" />
              <div className="h-3 w-44 mx-auto rounded-md bg-ink/[0.05] animate-pulse" />
            </div>
          </div>

          {/* Footer decoration — matches small icons row */}
          <div className="flex justify-center items-center gap-5 mt-12 sm:mt-16">
            <div className="w-4 h-4 rounded-sm bg-[#FBADDD]/40 animate-pulse" />
            <div className="w-3 h-3 rounded-full bg-[#E54B01]/40 animate-pulse" />
            <div className="w-4 h-4 rounded-sm bg-[#F4B83F]/40 animate-pulse" />
          </div>
        </div>

        {/* Share section teaser */}
        <div className="mt-8 md:mt-12 text-center space-y-3 px-4">
          <div className="h-12 sm:h-14 max-w-xs mx-auto rounded-[18px] border-[3px] border-ink/25 bg-paper/10 animate-pulse" />
          <div className="h-5 sm:h-6 max-w-lg mx-auto rounded-md bg-paper/10 animate-pulse" />
          <div className="h-4 max-w-md mx-auto rounded-md bg-paper/8 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
