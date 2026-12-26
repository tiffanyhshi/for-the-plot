"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useAuth } from "@/lib/hooks/use-auth";
import {
  usePreviousCards,
  useBoard,
  useStartBoard,
  useUpdateCell,
  useCreateCellImage,
  useDeleteCellImage,
  BingoCell as BingoCellType,
} from "@/lib/hooks/use-bingo";
import { useFriends } from "@/lib/hooks/use-social";
import { usePullToRefresh } from "@/lib/hooks/use-pull-to-refresh";
import { useBoardInviteBanner } from "@/lib/hooks/use-board-invite-banner";
import { getActiveBingoYear, getBoardPath } from "@/lib/bingo-config";
import { BingoGrid } from "@/components/bingo/bingo-grid";
import { CellDetailModal } from "@/components/bingo/cell-detail-modal";
import { CelebrationModal } from "@/components/bingo/celebration-modal";
import { ShareButton } from "@/components/bingo/share-button";
import { DoodleLayer } from "@/components/bingo/doodle-layer";
import { HamburgerMenu } from "@/components/bingo/hamburger-menu";
import { SignInModal } from "@/components/auth/sign-in-modal";
import { SetUsernameModal } from "@/components/bingo/set-username-modal";
import { BingoPageHeader } from "@/components/bingo/bingo-page-header";
import { BingoInstructions } from "@/components/bingo/bingo-instructions";
import { BingoTabs } from "@/components/bingo/bingo-tabs";
import { NewYearBoardBanner } from "@/components/bingo/new-year-board-banner";
import { LastYearBoardBanner } from "@/components/bingo/last-year-board-banner";
import { usePrefetchBingoRoutes } from "@/components/bingo/use-prefetch-bingo-routes";
import { FriendSuggestionsList } from "@/components/bingo/friend-suggestions-list";
import { FeedTeaser } from "@/components/bingo/feed-teaser";
import { OnboardingTooltip } from "@/components/bingo/onboarding-tooltip";
import { usePushPermissionModal } from "@/components/bingo/push-permission-provider";
import { AppStoreBanner } from "@/components/bingo/app-store-banner";
import { UserActivitySection } from "@/components/feed/user-activity-section";
import { useOnboarding } from "@/lib/hooks/use-onboarding";
import { User, Users, Sparkles, History } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function BoardScreen({ year }: { year: number }) {
  const { isAuthenticated, isLoading: authLoading, user, platform } = useAuth();
  const { update: updateSession } = useSession();
  const activeYear = getActiveBingoYear();
  const isActiveBoard = year === activeYear;
  const {
    data: card,
    isLoading: cardLoading,
    error,
    refetch,
  } = useBoard(year, { enabled: isAuthenticated });
  const { data: previousData } = usePreviousCards({ enabled: isAuthenticated });
  const { data: friendsData, refetch: refetchFriends } = useFriends();
  const {
    isVisible: showInviteBanner,
    dismiss: dismissInviteBanner,
    hasLastYearBoard,
    hasNewBoard,
  } = useBoardInviteBanner();
  const router = useRouter();
  const startBoardMutation = useStartBoard();
  const { prefetchPreviousBoardsRoute } = usePrefetchBingoRoutes();
  const updateCellMutation = useUpdateCell();
  const createCellImageMutation = useCreateCellImage();
  const deleteCellImageMutation = useDeleteCellImage();

  const {
    hasCompletedFirstGoal,
    hasAddedFirstFriend,
    markFirstGoalCompleted,
    markFirstFriendAdded,
  } = useOnboarding();

  const { showPushModal } = usePushPermissionModal();

  const [showSignInModal, setShowSignInModal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showUsernamePrompt, setShowUsernamePrompt] = useState(false);
  const [selectedCell, setSelectedCell] = useState<BingoCellType | null>(null);
  const [showFirstGoalTooltip, setShowFirstGoalTooltip] = useState(false);
  const [showFirstFriendTooltip, setShowFirstFriendTooltip] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);
  /** One NextAuth session refresh per mount when username is missing (recovers if DB was slow in session callback). */
  const attemptedWebSessionRefreshRef = useRef(false);

  const openNewBoard = async () => {
    try {
      await startBoardMutation.mutateAsync(activeYear);
      router.push(getBoardPath(activeYear));
    } catch {
      toast.error(`couldn't open your ${activeYear} board. try again.`);
    }
  };

  // No board for this year yet: go to the one they do have
  useEffect(() => {
    if (card === null) {
      router.replace("/your-bingo");
    }
  }, [card, router]);

  // Pull-to-refresh handler
  const handleRefresh = useCallback(async () => {
    await Promise.all([refetch(), refetchFriends()]);
  }, [refetch, refetchFriends]);

  usePullToRefresh(handleRefresh);

  // Show sign-in modal if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setShowSignInModal(true);
    } else {
      setShowSignInModal(false);
    }
  }, [isAuthenticated]);

  // Close username prompt as soon as session includes a username (fixes stuck modal after slow DB / session catch-up)
  useEffect(() => {
    if (user?.username) {
      setShowUsernamePrompt(false);
    }
  }, [user?.username]);

  // Show username prompt only if still missing after auth is settled (and one web session refresh if needed)
  useEffect(() => {
    if (!isAuthenticated || !user || user.username || authLoading) {
      return;
    }

    if (platform === "web" && !attemptedWebSessionRefreshRef.current) {
      attemptedWebSessionRefreshRef.current = true;
      void updateSession();
      return;
    }

    const timer = setTimeout(() => {
      setShowUsernamePrompt(true);
    }, 2000);
    return () => clearTimeout(timer);
  }, [isAuthenticated, user, authLoading, platform, updateSession]);

  // Update selectedCell when card data changes (after mutations)
  useEffect(() => {
    if (selectedCell && card) {
      const updatedCell = card.cells.find((c) => c.id === selectedCell.id);
      if (updatedCell) {
        setSelectedCell(updatedCell);

        // Check if this is their first completed goal
        if (updatedCell.completedAt && !hasCompletedFirstGoal) {
          const completedCount = card.cells.filter((c) => c.completedAt && c.index !== 12).length;
          if (completedCount === 1) {
            // This is their first goal! Show tooltip after celebration
            setTimeout(() => {
              setShowFirstGoalTooltip(true);
              markFirstGoalCompleted();

              // Show push permission modal after tooltip (if applicable)
              setTimeout(() => {
                showPushModal();
              }, 2500);
            }, 3000); // Show after celebration
          }
        }
      }
    }
  }, [card, selectedCell?.id, hasCompletedFirstGoal, markFirstGoalCompleted]); // eslint-disable-line react-hooks/exhaustive-deps

  // Check if user just added their first friend
  useEffect(() => {
    if (friendsData && friendsData.length === 1 && !hasAddedFirstFriend) {
      // They just added their first friend!
      setTimeout(() => {
        setShowFirstFriendTooltip(true);
        markFirstFriendAdded();
      }, 1000);
    }
  }, [friendsData, hasAddedFirstFriend, markFirstFriendAdded]);

  const handleCellDetailSave = async (updates: {
    label?: string;
    description?: string;
    completedAt?: string | null;
  }) => {
    if (!selectedCell) return;

    await updateCellMutation.mutateAsync({
      cellId: selectedCell.id,
      updates,
    });
  };

  const handleCreateCellImage = async (cellId: string, data: { url: string; alt?: string }) => {
    await createCellImageMutation.mutateAsync({ cellId, data });
  };

  const handleDeleteCellImage = async (cellId: string, imageId: string) => {
    await deleteCellImageMutation.mutateAsync({ cellId, imageId });
  };

  const handleShowCelebration = () => {
    setShowCelebration(true);
  };

  const handleCelebrationAddPhotos = () => {
    setShowCelebration(false);
    // Modal is already open with selectedCell, user can add progress photos
  };

  // Loading state
  if (authLoading || (isAuthenticated && cardLoading)) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div
            className="w-20 h-20 rounded-[18px] flex items-center justify-center mx-auto mb-6 border-[3px] border-ink animate-pulse shadow-folk-cell"
            style={{ backgroundColor: "#E54B01" }}
          >
            <Sparkles className="w-10 h-10 animate-pulse text-paper" strokeWidth={1} />
          </div>
          <p className="text-2xl font-black uppercase tracking-wide text-paper">
            loading your bingo card...
          </p>
        </div>
      </div>
    );
  }

  // Error state (only show error if authenticated - otherwise show sign-in modal)
  if (error && isAuthenticated) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center p-6">
        <div
          className="bg-paper rounded-[24px] p-10 max-w-md text-center border-[4px] shadow-folk-card"
          style={{ borderColor: "#E54B01" }}
        >
          <p className="font-black text-3xl mb-4 uppercase" style={{ color: "#E54B01" }}>
            oops!
          </p>
          <p className="text-ink text-lg font-bold">something went wrong. please refresh.</p>
          {!isActiveBoard && (
            <Link
              href={getBoardPath(activeYear)}
              className="mt-4 min-h-[44px] inline-flex items-center font-black lowercase underline"
            >
              go to your {activeYear} card
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (!card) {
    // If not authenticated and no card, show loading state with sign-in modal
    if (!isAuthenticated) {
      return (
        <div className="min-h-screen bg-ink">
          <SignInModal
            isOpen={showSignInModal}
            onClose={() => {
              // Only allow closing if authenticated
              if (isAuthenticated) {
                setShowSignInModal(false);
              }
            }}
            title="sign in to create your bingo card"
            description={`track your ${activeYear} goals and resolutions with a fun bingo card!`}
          />
        </div>
      );
    }
    return null;
  }

  const previousBoardsCount = previousData?.boards.length ?? 0;

  return (
    <div className="min-h-screen bg-ink relative overflow-hidden">
      {/* App Store Banner (web only) */}
      <AppStoreBanner />

      {/* Hamburger Menu */}
      <HamburgerMenu />

      {/* Main poster container */}
      <div
        className={`container mx-auto px-3 sm:px-4 ${
          platform === "capacitor" ? "pt-[calc(env(safe-area-inset-top)+4rem)]" : "pt-20"
        } pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:py-12 max-w-6xl relative z-10`}
      >
        {/* Centered Poster Frame */}
        <div
          ref={cardRef}
          className="bg-paper rounded-[20px] sm:rounded-[28px] p-4 sm:p-8 md:p-12 lg:p-16 relative border-[3px] sm:border-[4px] border-ink shadow-folk-card"
        >
          {/* Doodle decorations */}
          <DoodleLayer />

          {/* Header with title and instructions */}
          <BingoPageHeader year={card.year} />

          {/* Tabs */}
          <BingoTabs />

          {!isActiveBoard && showInviteBanner && (
            <NewYearBoardBanner
              activeYear={activeYear}
              onDismiss={dismissInviteBanner}
              onStart={openNewBoard}
              isStarting={startBoardMutation.isPending}
            />
          )}

          {isActiveBoard && hasLastYearBoard && <LastYearBoardBanner year={activeYear - 1} />}

          <BingoInstructions />

          {/* Bingo Grid - Whimsical Charm Palette */}
          <div ref={gridContainerRef}>
            <h3 className="text-2xl font-black uppercase text-paper text-center mb-2 tracking-tight">
              {card.title}
            </h3>

            <BingoGrid
              cardId={card.id}
              cells={card.cells}
              onCellClick={setSelectedCell}
              paletteKey="option6"
            />
            {(() => {
              // Calculate stats (excluding FREE space at index 12)
              const cellsWithoutFree = card.cells.filter((c) => c.index !== 12);
              const goalsSet = cellsWithoutFree.filter((c) => c.label && c.label.trim()).length;
              const goalsOpen = goalsSet - cellsWithoutFree.filter((c) => c.completedAt).length;
              const allSet = goalsSet === 24;

              return (
                <div className="text-center mt-6">
                  {!allSet ? (
                    <p
                      className="text-sm sm:text-base font-bold lowercase"
                      style={{ color: "#C46C46" }}
                    >
                      <span className="font-black" style={{ color: "#E54B01" }}>
                        {goalsSet}
                      </span>{" "}
                      goals set ·{" "}
                      <span className="font-black" style={{ color: "#E54B01" }}>
                        {24 - goalsSet}
                      </span>{" "}
                      open slots
                    </p>
                  ) : (
                    <p className="text-sm sm:text-base font-bold lowercase">
                      <span className="font-black" style={{ color: "#E54B01" }}>
                        {goalsSet}
                      </span>{" "}
                      goals ·{" "}
                      <span className="font-black" style={{ color: "#E54B01" }}>
                        {goalsOpen}
                      </span>{" "}
                      in progress
                    </p>
                  )}
                  {/* Inspiration Teaser */}
                  <div className="text-center mb-6 md:mb-1 pt-2">
                    <Link
                      href="/public-bingo-cards"
                      className="text-xs sm:text-sm font-black lowercase text-ink underline hover:no-underline inline-flex items-center gap-1.5"
                      style={{ color: "#BC94AF" }}
                    >
                      feeling stuck? check out some inspo here →
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="#F4B83F">
                        <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
                      </svg>
                    </Link>
                  </div>
                  {goalsSet < 24 && (
                    <p
                      className="text-xs sm:text-sm font-bold lowercase text-paper/60 mt-1"
                      style={{ color: "#C0BFCD" }}
                    >
                      (psst... no need to hit 24 goals. fill from the center out.)
                    </p>
                  )}

                  {/* The way to the new board once the banner is dismissed */}
                  {!isActiveBoard && !showInviteBanner && (
                    <button
                      type="button"
                      onClick={openNewBoard}
                      disabled={startBoardMutation.isPending}
                      className="mt-4 min-h-[44px] inline-flex items-center justify-center text-sm font-black lowercase text-ink underline disabled:opacity-60"
                    >
                      {hasNewBoard ? "go to" : "fill out"} your {activeYear} board →
                    </button>
                  )}

                  {/* Previous Boards Entry Point */}
                  <div className="mt-5 flex justify-center">
                    <Link
                      href="/your-bingo/previous"
                      prefetch
                      onMouseEnter={prefetchPreviousBoardsRoute}
                      onFocus={prefetchPreviousBoardsRoute}
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#F4B83F]/20 text-ink font-black text-xs sm:text-sm lowercase border-[2px] border-ink shadow-folk-cell transition-all hover:scale-[1.02]"
                    >
                      <History className="w-4 h-4 text-[#E54B01]" strokeWidth={2.5} />
                      {previousBoardsCount > 0
                        ? `previous boards (${previousBoardsCount}) →`
                        : "previous boards →"}
                    </Link>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Footer decoration - Whimsical Charm colors */}
          <div className="flex justify-center items-center gap-5 mt-16">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#FBADDD">
              <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
            </svg>
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "#E54B01" }} />
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#F4B83F">
              <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
            </svg>
          </div>
        </div>

        {/* Share Section */}
        <div className="mt-8 md:mt-12 text-center space-y-3 md:space-y-4 px-4">
          <ShareButton username={user?.username || null} year={isActiveBoard ? undefined : year} />

          <div className="space-y-1">
            <p className="font-black text-lg sm:text-xl md:text-2xl lowercase text-paper tracking-wide">
              don&rsquo;t be shy. send your card to the group chat.
            </p>
            <p className="text-sm sm:text-base font-bold lowercase" style={{ color: "#BC94AF" }}>
              download the app to get updates when your friends check things off.
            </p>
          </div>
        </div>

        {/* Feed Teaser - Show recent activity */}
        <FeedTeaser />

        {/* Friends Section */}
        {friendsData && friendsData.length > 0 && (
          <div className="mt-12 md:mt-16 px-4">
            <div className="flex items-center gap-3 sm:gap-4 mb-6 md:mb-8">
              <Users className="w-5 h-5 sm:w-6 sm:h-6 text-paper" strokeWidth={3} />
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase text-paper tracking-tight">
                friends&rsquo; bingos
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {friendsData.map((friend) => (
                <Link
                  key={friend.id}
                  href={`/bingo/${friend.username}`}
                  className="group bg-paper border-[3px] border-ink rounded-[18px] sm:rounded-[20px] p-4 sm:p-6 hover:shadow-folk-button transition-all hover:scale-105"
                >
                  <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#BC94AF] border-[2px] sm:border-[3px] border-ink rounded-full flex items-center justify-center overflow-hidden shadow-folk-button flex-shrink-0">
                      {friend.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={friend.image}
                          alt={friend.username || "Friend"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5 sm:w-6 sm:h-6 text-paper" strokeWidth={3} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-black text-base sm:text-lg lowercase text-ink truncate">
                        @{friend.username}
                      </p>
                    </div>
                  </div>
                  {friend.card &&
                    (() => {
                      // Calculate friend's goals (excluding FREE space)
                      const goalsSet = friend.card.filledCells; // Non-empty labels
                      const completed = friend.card.completedCells;

                      return (
                        <div className="text-sm font-bold lowercase text-ink/70">
                          {goalsSet > 0 ? (
                            <>
                              <span className="font-black text-[#E54B01]">{goalsSet}</span> goals ·{" "}
                              <span className="font-black text-[#F4B83F]">{completed}</span> done
                            </>
                          ) : (
                            <span className="text-ink/50">hasn&rsquo;t started yet</span>
                          )}
                        </div>
                      );
                    })()}
                </Link>
              ))}
            </div>

            {/* Friend Suggestions */}
            <FriendSuggestionsList />
          </div>
        )}

        {/* Recent Activity Section */}
        {user?.username && (
          <div className="mt-8">
            <UserActivitySection username={user.username} title="your recent activity" />
          </div>
        )}
      </div>

      {/* Modals */}
      <CellDetailModal
        cell={selectedCell}
        isOpen={!!selectedCell}
        onClose={() => setSelectedCell(null)}
        onSave={handleCellDetailSave}
        onCreateCellImage={handleCreateCellImage}
        onDeleteCellImage={handleDeleteCellImage}
        onShowCelebration={handleShowCelebration}
      />

      <CelebrationModal
        isOpen={showCelebration}
        onClose={() => setShowCelebration(false)}
        onAddPhotos={handleCelebrationAddPhotos}
      />

      {/* Onboarding Tooltips */}
      <OnboardingTooltip
        show={showFirstGoalTooltip}
        onDismiss={() => setShowFirstGoalTooltip(false)}
        title="nice!"
        message="your friends can see this in their feed. check it out to see what they're up to too!"
        delay={0}
      />

      <OnboardingTooltip
        show={showFirstFriendTooltip}
        onDismiss={() => setShowFirstFriendTooltip(false)}
        title="✨ new!"
        message="see your friend's updates in your feed. check back often to cheer them on!"
        delay={0}
      />

      <SetUsernameModal isOpen={showUsernamePrompt} onClose={() => setShowUsernamePrompt(false)} />
    </div>
  );
}
