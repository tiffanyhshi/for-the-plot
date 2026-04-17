function FeedCardSkeleton({ tallPhotoRow }: { tallPhotoRow?: boolean }) {
  return (
    <div className="bg-paper border-[3px] border-ink rounded-[20px] p-4 sm:p-6 shadow-folk-button">
      {/* Header row — matches FeedItemCard: avatar + column */}
      <div className="flex items-start gap-3 sm:gap-4 mb-3 sm:mb-4">
        <div
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-[2px] sm:border-[3px] border-ink/25 bg-ink/[0.06] animate-pulse flex-shrink-0"
          aria-hidden
        />
        <div className="flex-1 min-w-0 space-y-2 sm:space-y-2.5 pt-0.5">
          <div className="h-4 sm:h-5 w-[85%] max-w-md rounded-md bg-ink/[0.07] animate-pulse" />
          <div className="h-3 sm:h-4 w-[55%] rounded-md bg-ink/[0.05] animate-pulse" />
          {tallPhotoRow && (
            <div className="mt-3 flex gap-2">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg border-[2px] border-ink/20 bg-ink/[0.06] animate-pulse flex-shrink-0" />
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg border-[2px] border-ink/20 bg-ink/[0.06] animate-pulse flex-shrink-0" />
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg border-[2px] border-ink/20 bg-ink/[0.06] animate-pulse flex-shrink-0 hidden sm:block" />
            </div>
          )}
        </div>
      </div>
      {/* Actions — pl matches congrats/comment row */}
      <div className="flex items-center gap-3 sm:gap-4 mb-0 pl-[52px] sm:pl-[64px]">
        <div className="h-9 sm:h-10 min-w-[5.5rem] rounded-full border-[2px] border-ink/25 bg-ink/[0.06] animate-pulse" />
        <div className="h-9 sm:h-10 min-w-[5.5rem] rounded-full border-[2px] border-ink/25 bg-ink/[0.06] animate-pulse" />
      </div>
    </div>
  );
}

export default function FeedLoading() {
  return (
    <div className="min-h-screen bg-ink relative overflow-hidden">
      <div className="container mx-auto px-3 sm:px-4 pt-20 pb-6 md:py-12 max-w-3xl">
        {/* Page header — matches feed title + tagline */}
        <div className="text-center mb-6 md:mb-8">
          <div className="h-10 sm:h-12 md:h-14 max-w-[9rem] sm:max-w-[11rem] mx-auto rounded-xl bg-paper/15 border-[3px] border-ink/25 animate-pulse mb-2 md:mb-3" />
          <div className="h-4 sm:h-5 max-w-md mx-auto rounded-md bg-paper/10 animate-pulse" />
        </div>

        {/* BingoTabs — px-4 sm:px-6 py-2 sm:py-3, gap-2 sm:gap-4, rounded-[12px] sm:rounded-[16px] */}
        <div className="flex justify-center gap-2 sm:gap-4 mb-6 md:mb-8">
          <div className="h-10 sm:h-12 w-[9.5rem] sm:w-[11rem] rounded-[12px] sm:rounded-[16px] border-[3px] border-ink/30 bg-paper/12 animate-pulse" />
          <div className="h-10 sm:h-12 w-[9.5rem] sm:w-[11rem] rounded-[12px] sm:rounded-[16px] border-[3px] border-ink/30 bg-paper/12 animate-pulse" />
        </div>

        {/* Feed list — space-y-4 */}
        <div className="space-y-4">
          <FeedCardSkeleton tallPhotoRow />
          <FeedCardSkeleton />
        </div>
      </div>
    </div>
  );
}
