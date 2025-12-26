"use client";

import { useFeed } from "@/lib/hooks/use-feed";
import { useFriends } from "@/lib/hooks/use-social";
import { FeedItemCard } from "@/components/feed/feed-item-card";
import { Activity, ArrowRight, UserPlus, Users } from "lucide-react";
import Link from "next/link";

export function FeedTeaser() {
  const { data, isLoading } = useFeed();
  const { data: friendsData } = useFriends();

  // Get first 2-3 items
  const recentItems = data?.pages?.[0]?.items?.slice(0, 3) || [];
  const hasFriends = (friendsData?.length || 0) > 0;

  // Empty state: No friends yet
  if (!hasFriends && !isLoading) {
    return (
      <div className="mt-12 md:mt-16 px-4">
        <div className="bg-paper border-[3px] border-ink rounded-[20px] p-6 sm:p-8 text-center">
          <div className="flex justify-center mb-4">
            <Users className="w-12 h-12 text-[#BC94AF]" strokeWidth={2.5} />
          </div>
          <h3 className="text-xl sm:text-2xl font-black uppercase text-ink mb-2">
            your feed is lonely
          </h3>
          <p className="text-sm sm:text-base font-bold lowercase text-ink/70 mb-6">
            add some friends to see their activity here!
          </p>
          <Link
            href="/feed"
            className="inline-flex items-center gap-2 bg-[#BC94AF] hover:bg-[#A87E9F] text-paper font-black text-base uppercase rounded-[18px] px-6 py-3 border-[3px] border-ink shadow-folk-button transition-all hover:scale-105"
          >
            <UserPlus className="w-5 h-5" strokeWidth={3} />
            add friends
          </Link>
        </div>
      </div>
    );
  }

  // Don't show if no items yet (but has friends)
  if (isLoading || recentItems.length === 0) {
    return null;
  }

  return (
    <div className="mt-12 md:mt-16 px-4">
      {/* Header */}
      <div className="mb-6 md:mb-8">
        <div className="flex items-center gap-3 sm:gap-4">
          <Activity className="w-5 h-5 sm:w-6 sm:h-6 text-paper flex-shrink-0" strokeWidth={3} />
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase text-paper tracking-tight">
            what your friends are up to
          </h2>
        </div>
      </div>

      {/* Feed Items Preview */}
      <div className="space-y-4">
        {recentItems.slice(0, 2).map((item) => (
          <FeedItemCard key={item.id} item={item} />
        ))}
      </div>

      {/* Call to Action */}
      <Link
        href="/feed"
        className="mt-6 flex items-center justify-center gap-2 bg-[#FBBC47] hover:bg-[#F4B83F] text-ink font-black text-base sm:text-lg uppercase rounded-[18px] py-3 sm:py-4 border-[3px] border-ink shadow-folk-button transition-all hover:scale-105"
      >
        <Activity className="w-5 h-5" strokeWidth={3} />
        see all updates
        <ArrowRight className="w-5 h-5" strokeWidth={3} />
      </Link>
    </div>
  );
}
