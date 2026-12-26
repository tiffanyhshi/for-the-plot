"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, History, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/hooks/use-auth";
import { usePreviousCards } from "@/lib/hooks/use-bingo";
import { usePullToRefresh } from "@/lib/hooks/use-pull-to-refresh";
import { getActiveBingoYear } from "@/lib/bingo-config";
import { AppStoreBanner } from "@/components/bingo/app-store-banner";
import { HamburgerMenu } from "@/components/bingo/hamburger-menu";
import { PreviousBoardsList } from "@/components/bingo/previous-boards-list";
import { SignInModal } from "@/components/auth/sign-in-modal";

export default function PreviousBoardsPage() {
  const { isAuthenticated, isLoading: authLoading, platform } = useAuth();
  const { data, isLoading, error, refetch } = usePreviousCards({
    enabled: isAuthenticated,
  });
  const [showSignInModal, setShowSignInModal] = useState(false);

  const handleRefresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  usePullToRefresh(handleRefresh);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setShowSignInModal(true);
    } else {
      setShowSignInModal(false);
    }
  }, [authLoading, isAuthenticated]);

  const activeYear = data?.activeYear ?? getActiveBingoYear();

  if (authLoading || (isAuthenticated && isLoading)) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-paper animate-spin" strokeWidth={3} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-ink">
        <SignInModal
          isOpen={showSignInModal}
          onClose={() => {
            if (isAuthenticated) setShowSignInModal(false);
          }}
          title="sign in to view previous boards"
          description="check back on your past bingo cards anytime!"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink relative overflow-hidden">
      <AppStoreBanner />
      <HamburgerMenu />

      <div
        className={`container mx-auto px-3 sm:px-4 ${
          platform === "capacitor"
            ? "pt-[calc(env(safe-area-inset-top)+4rem)]"
            : "pt-20"
        } pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:py-12 max-w-3xl relative z-10`}
      >
        <div className="mb-4">
          <Link
            href="/your-bingo"
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-black lowercase text-[#BC94AF] hover:text-paper transition-colors px-1"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={3} />
            back to {activeYear} board
          </Link>
        </div>

        <div className="text-center mb-6 md:mb-8 space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#F4B83F] border-[3px] border-ink shadow-folk-button mb-1">
            <History className="w-6 h-6 text-ink" strokeWidth={2.5} />
          </div>
          <h1 className="text-3xl sm:text-5xl font-black uppercase text-paper tracking-tight">
            previous boards
          </h1>
          <p className="text-sm sm:text-base font-bold lowercase text-paper/70">
            your earlier bingo boards, saved for nostalgia.
          </p>
        </div>

        {error ? (
          <div className="bg-paper border-[3px] border-[#E54B01] rounded-[20px] p-6 text-center space-y-3">
            <p className="font-black text-xl uppercase text-[#E54B01]">oops!</p>
            <p className="text-sm font-bold lowercase text-ink">
              couldn&apos;t load your previous boards. pull down or tap below to retry.
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="min-h-[44px] px-5 py-2 rounded-full bg-[#E54B01] text-paper font-black text-sm lowercase border-[2px] border-ink shadow-folk-button"
            >
              try again
            </button>
          </div>
        ) : (
          <PreviousBoardsList activeYear={activeYear} boards={data?.boards ?? []} />
        )}
      </div>
    </div>
  );
}
