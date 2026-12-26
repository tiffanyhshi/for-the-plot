"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Lock, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/hooks/use-auth";
import { useBingoCard, type BingoCell } from "@/lib/hooks/use-bingo";
import { usePullToRefresh } from "@/lib/hooks/use-pull-to-refresh";
import { AppStoreBanner } from "@/components/bingo/app-store-banner";
import { HamburgerMenu } from "@/components/bingo/hamburger-menu";
import { DoodleLayer } from "@/components/bingo/doodle-layer";
import { BingoPageHeader } from "@/components/bingo/bingo-page-header";
import { BingoGrid } from "@/components/bingo/bingo-grid";
import { CellViewModal } from "@/components/bingo/cell-view-modal";
import { SignInModal } from "@/components/auth/sign-in-modal";

export default function PreviousBoardDetailPage() {
  const params = useParams();
  const cardId = params.cardId as string;
  const { isAuthenticated, isLoading: authLoading, platform } = useAuth();
  const { data, isLoading, error, refetch } = useBingoCard(cardId, {
    enabled: isAuthenticated && !!cardId,
  });
  const [selectedCell, setSelectedCell] = useState<BingoCell | null>(null);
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
          title="sign in to view this board"
          description="sign in to look back at your past bingo boards."
        />
      </div>
    );
  }

  if (error || !data?.card) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center p-6">
        <div className="bg-paper rounded-[24px] p-8 max-w-md text-center border-[4px] border-[#E54B01] shadow-folk-card space-y-4">
          <p className="font-black text-3xl uppercase text-[#E54B01]">board not found</p>
          <p className="text-base font-bold lowercase text-ink/75">
            we couldn&apos;t open that previous board.
          </p>
          <Link
            href="/your-bingo/previous"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#E54B01] text-paper font-black text-sm lowercase px-5 py-2.5 rounded-full border-[3px] border-ink shadow-folk-button"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={3} />
            back to previous boards
          </Link>
        </div>
      </div>
    );
  }

  const { card, activeYear } = data;
  const cellsWithoutFree = card.cells.filter((c) => c.index !== 12);
  const goalsSet = cellsWithoutFree.filter((c) => c.label.trim().length > 0).length;
  const completedCount = cellsWithoutFree.filter((c) => c.completedAt !== null).length;

  return (
    <div className="min-h-screen bg-ink relative overflow-hidden">
      <AppStoreBanner />
      <HamburgerMenu />

      <div
        className={`container mx-auto px-3 sm:px-4 ${
          platform === "capacitor"
            ? "pt-[calc(env(safe-area-inset-top)+4rem)]"
            : "pt-20"
        } pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:py-12 max-w-6xl relative z-10`}
      >
        <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
          <Link
            href="/your-bingo/previous"
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-black lowercase text-[#BC94AF] hover:text-paper transition-colors px-1"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={3} />
            previous boards
          </Link>

          <Link
            href="/your-bingo"
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-black lowercase bg-paper text-ink px-4 py-2 rounded-full border-[2px] border-ink shadow-folk-cell hover:scale-[1.02] transition-transform"
          >
            go to {activeYear} board →
          </Link>
        </div>

        <div className="bg-paper rounded-[20px] sm:rounded-[28px] p-4 sm:p-8 md:p-12 lg:p-16 relative border-[3px] sm:border-[4px] border-ink shadow-folk-card">
          <DoodleLayer />

          <div className="flex justify-center mb-3 relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#BC94AF]/25 border-[2px] border-ink text-xs font-black lowercase text-ink">
              <Lock className="w-3.5 h-3.5" strokeWidth={2.5} />
              past board · read-only
            </span>
          </div>

          <BingoPageHeader
            year={card.year}
            subtitle="tap any square to look back at your progress photos"
          />

          <BingoGrid
            cardId={card.id}
            cells={card.cells}
            onCellClick={setSelectedCell}
            paletteKey="option6"
            showEditIcon={false}
          />

          <div className="text-center mt-6">
            <p className="text-sm sm:text-base font-bold lowercase" style={{ color: "#C46C46" }}>
              <span className="font-black" style={{ color: "#E54B01" }}>
                {goalsSet}
              </span>{" "}
              goals ·{" "}
              <span className="font-black" style={{ color: "#E54B01" }}>
                {completedCount}
              </span>{" "}
              completed
            </p>
          </div>
        </div>
      </div>

      <CellViewModal
        cell={selectedCell}
        isOpen={!!selectedCell}
        onClose={() => setSelectedCell(null)}
      />
    </div>
  );
}
