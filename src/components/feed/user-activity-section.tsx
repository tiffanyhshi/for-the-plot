"use client";

import { useUserFeed } from "@/lib/hooks/use-feed";
import { FeedItemCard } from "./feed-item-card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface UserActivitySectionProps {
  username: string;
  title?: string;
}

export function UserActivitySection({
  username,
  title = "recent activity",
}: UserActivitySectionProps) {
  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useUserFeed(username);

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-ink/40" strokeWidth={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-sm font-bold lowercase text-ink/60">couldn&apos;t load activity</p>
      </div>
    );
  }

  const allItems = data?.pages.flatMap((page) => page.items) ?? [];

  if (allItems.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-sm font-bold lowercase text-ink/60">no activity yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Section heading */}
      <h2 className="text-base sm:text-lg font-black lowercase text-ink px-2">{title}</h2>

      {/* Feed items */}
      <div className="space-y-4">
        {allItems.map((item) => (
          <FeedItemCard key={item.id} item={item} />
        ))}
      </div>

      {/* Load more button */}
      {hasNextPage && (
        <div className="flex justify-center pt-4">
          <Button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="bg-[#A8B18A] hover:bg-[#A8B18A]/90 text-ink font-black text-sm uppercase rounded-[18px] px-6 py-3 border-[3px] border-ink shadow-folk-cell"
          >
            {isFetchingNextPage ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" strokeWidth={3} />
                loading...
              </>
            ) : (
              "load more"
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
