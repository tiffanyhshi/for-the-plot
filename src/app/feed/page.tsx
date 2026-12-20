"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "@/lib/hooks/use-auth";
import { useFeed } from "@/lib/hooks/use-feed";
import { useFriends } from "@/lib/hooks/use-social";
import { usePullToRefresh } from "@/lib/hooks/use-pull-to-refresh";
import { useBoardInviteBanner } from "@/lib/hooks/use-board-invite-banner";
import { HamburgerMenu, HamburgerMenuRef } from "@/components/bingo/hamburger-menu";
import { SignInModal } from "@/components/auth/sign-in-modal";
import { FeedItemCard } from "@/components/feed/feed-item-card";
import { FriendSuggestionsCarousel } from "@/components/feed/friend-suggestions-carousel";
import { BingoTabs } from "@/components/bingo/bingo-tabs";
import { NewYearBoardBanner } from "@/components/bingo/new-year-board-banner";
import { AppStoreBanner } from "@/components/bingo/app-store-banner";
import { Loader2, UserPlus, Sparkles } from "lucide-react";
import Link from "next/link";

export default function FeedPage() {
  const { isAuthenticated, isLoading: authLoading, platform } = useAuth();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, refetch } = useFeed();
  const { data: friendsData, refetch: refetchFriends } = useFriends();
  const {
    isVisible: showInviteBanner,
    dismiss: dismissInviteBanner,
    activeYear,
    hasPreviousBoards,
  } = useBoardInviteBanner();
  const [showSignInModal, setShowSignInModal] = useState(false);
  const hamburgerMenuRef = useRef<HamburgerMenuRef>(null);

  const hasFriends = (friendsData?.length || 0) > 0;

  // Pull-to-refresh handler
  const handleRefresh = useCallback(async () => {
    await Promise.all([refetch(), refetchFriends()]);
  }, [refetch, refetchFriends]);

  usePullToRefresh(handleRefresh);

  // Show sign-in modal if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setShowSignInModal(true);
    }
  }, [isAuthenticated, authLoading]);

  // Scroll to feed item from notification (only once)
  useEffect(() => {
    if (data && typeof window !== "undefined") {
      const hash = window.location.hash.slice(1); // Remove the '#'
      if (hash) {
        // Wait for the DOM to be fully rendered
        setTimeout(() => {
          const element = document.getElementById(hash);
          if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
            // Add a brief highlight effect
            element.classList.add("highlight-pulse");
            setTimeout(() => {
              element.classList.remove("highlight-pulse");
            }, 2000);
            // Clear the hash so we don't scroll again on data updates
            window.history.replaceState(null, "", window.location.pathname);
          }
        }, 300);
      }
    }
  }, [data]);

  // Loading state
  if (authLoading || (isLoading && !data)) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-paper animate-spin" strokeWidth={3} />
      </div>
    );
  }

  // Unauthenticated state
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <SignInModal
          isOpen={showSignInModal}
          onClose={() => {
            if (isAuthenticated) {
              setShowSignInModal(false);
            }
          }}
          title="Sign in to see your feed"
          description="See what you and your friends are up to!"
        />
      </div>
    );
  }

  const feedItems = data?.pages.flatMap((page) => page.items) || [];

  return (
    <div className="min-h-screen bg-ink relative overflow-hidden">
      {/* App Store Banner (web only) */}
      <AppStoreBanner />

      {/* Hamburger Menu */}
      <HamburgerMenu ref={hamburgerMenuRef} />

      {/* Main container */}
      <div
        className={`container mx-auto px-3 sm:px-4 ${
          platform === "capacitor" ? "pt-[calc(env(safe-area-inset-top)+4rem)]" : "pt-20"
        } pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:py-12 max-w-3xl`}
      >
        {/* Header */}
        <div className="text-center mb-6 md:mb-8">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black uppercase text-paper tracking-tight mb-2">
            feed
          </h1>
          <p className="text-base sm:text-lg font-bold lowercase text-paper/70">
            your friends&rsquo; chaos (plus yours).
          </p>
        </div>

        {/* Tabs */}
        <BingoTabs />

        {/* 2027 Entry Invite Banner (when user opens app & hasn't started 2027 board yet) */}
        {showInviteBanner && (
          <NewYearBoardBanner
            activeYear={activeYear}
            hasPreviousBoards={hasPreviousBoards}
            onDismiss={dismissInviteBanner}
            ctaHref={`/your-bingo?setup=${activeYear}`}
          />
        )}

        {/* Feed items */}
        {feedItems.length === 0 ? (
          <div className="bg-paper border-[3px] border-ink rounded-[20px] p-6 sm:p-8 text-center space-y-4">
            <div className="flex justify-center">
              {hasFriends ? (
                <Sparkles className="w-12 h-12 sm:w-16 sm:h-16 text-[#F4B83F]" strokeWidth={2.5} />
              ) : (
                <UserPlus className="w-12 h-12 sm:w-16 sm:h-16 text-[#BC94AF]" strokeWidth={2.5} />
              )}
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-black uppercase text-ink mb-2">
                {hasFriends ? "nothing here yet" : "your feed is empty"}
              </h3>
              <p className="text-sm sm:text-base font-bold lowercase text-ink/70 mb-4">
                {hasFriends
                  ? "your friends haven't started adding goals yet. be the first!"
                  : "add friends to see their progress and cheer them on!"}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  href="/your-bingo"
                  className="inline-flex items-center justify-center gap-2 bg-[#F4B83F] hover:bg-[#FBBC47] text-ink font-black text-base uppercase rounded-[18px] px-6 py-3 border-[3px] border-ink shadow-folk-button transition-all hover:scale-105"
                >
                  <Sparkles className="w-5 h-5" strokeWidth={3} />
                  start your bingo
                </Link>
                {!hasFriends && (
                  <button
                    onClick={() => hamburgerMenuRef.current?.openAddFriend()}
                    className="inline-flex items-center justify-center gap-2 bg-[#BC94AF] hover:bg-[#A87E9F] text-paper font-black text-base uppercase rounded-[18px] px-6 py-3 border-[3px] border-ink shadow-folk-button transition-all hover:scale-105"
                  >
                    <UserPlus className="w-5 h-5" strokeWidth={3} />
                    add friends
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {feedItems.map((item, index) => (
              <div key={item.id}>
                <FeedItemCard item={item} />
                {/* Show friend suggestions after 6th item if there are 8+ items */}
                {index === 5 && feedItems.length >= 8 && (
                  <div className="my-4">
                    <FriendSuggestionsCarousel />
                  </div>
                )}
              </div>
            ))}

            {/* Show friend suggestions at bottom if fewer than 8 items */}
            {feedItems.length < 8 && feedItems.length > 0 && (
              <div className="mt-4">
                <FriendSuggestionsCarousel />
              </div>
            )}

            {/* Load more button */}
            {hasNextPage && (
              <div className="text-center pt-4">
                <button
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                  className="bg-paper border-[3px] border-ink rounded-full px-6 py-3 font-black uppercase text-ink hover:bg-paper/90 transition-colors disabled:opacity-50"
                >
                  {isFetchingNextPage ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      loading...
                    </span>
                  ) : (
                    "load more"
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
