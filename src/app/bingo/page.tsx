"use client";

import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/hooks/use-auth";
import {
  useActiveCard,
  useUpdateCard,
  useUpdateCell,
  useCreateCellImage,
  useDeleteCellImage,
  BingoCell as BingoCellType,
} from "@/lib/hooks/use-bingo";
import { BingoGrid } from "@/components/bingo/bingo-grid";
import { CellDetailModal } from "@/components/bingo/cell-detail-modal";
import { CelebrationModal } from "@/components/bingo/celebration-modal";
import { ShareButton } from "@/components/bingo/share-button";
import { DoodleLayer } from "@/components/bingo/doodle-layer";
import { HamburgerMenu } from "@/components/bingo/hamburger-menu";
import { SignInModal } from "@/components/auth/sign-in-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RefreshCw, Edit2, Check } from "lucide-react";
import { toast } from "sonner";

export default function BingoPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { data: card, isLoading: cardLoading, error } = useActiveCard();
  const updateCardMutation = useUpdateCard();
  const updateCellMutation = useUpdateCell();
  const createCellImageMutation = useCreateCellImage();
  const deleteCellImageMutation = useDeleteCellImage();

  const [showSignInModal, setShowSignInModal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [selectedCell, setSelectedCell] = useState<BingoCellType | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState("");

  const cardRef = useRef<HTMLDivElement>(null);

  // Show sign-in modal if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setShowSignInModal(true);
    } else {
      setShowSignInModal(false);
    }
  }, [isAuthenticated]);

  // Update title value when card loads
  useEffect(() => {
    if (card) {
      setTitleValue(card.title);
    }
  }, [card]);

  // Update selectedCell when card data changes (after mutations)
  useEffect(() => {
    if (selectedCell && card) {
      const updatedCell = card.cells.find(c => c.id === selectedCell.id);
      if (updatedCell) {
        setSelectedCell(updatedCell);
      }
    }
  }, [card, selectedCell?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTitleSave = async () => {
    if (!card || titleValue === card.title) {
      setIsEditingTitle(false);
      return;
    }

    try {
      await updateCardMutation.mutateAsync({
        cardId: card.id,
        updates: { title: titleValue },
      });
      setIsEditingTitle(false);
      toast.success("Title updated!");
    } catch (error) {
      console.error("Error updating title:", error);
      toast.error("Failed to update title");
    }
  };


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
          <div className="w-20 h-20 rounded-[18px] flex items-center justify-center mx-auto mb-6 border-[3px] border-ink animate-pulse shadow-folk-cell" style={{ backgroundColor: '#E54B01' }}>
            <RefreshCw className="w-10 h-10 animate-spin text-paper" strokeWidth={3} />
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
        <div className="bg-paper rounded-[24px] p-10 max-w-md text-center border-[4px] shadow-folk-card" style={{ borderColor: '#E54B01' }}>
          <p className="font-black text-3xl mb-4 uppercase" style={{ color: '#E54B01' }}>
            oops!
          </p>
          <p className="text-ink text-lg font-bold">
            something went wrong. please refresh.
          </p>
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
            title="Sign in to create your bingo card"
            description="Track your 2026 goals and resolutions with a fun bingo card!"
          />
        </div>
      );
    }
    return null;
  }

  return (
    <div className="min-h-screen bg-ink relative overflow-hidden">
      {/* Hamburger Menu */}
      <HamburgerMenu />

      {/* Main poster container */}
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-6xl relative z-10">
        {/* Centered Poster Frame */}
        <div
          ref={cardRef}
          className="bg-paper rounded-[28px] p-8 md:p-12 lg:p-16 relative border-[4px] border-ink shadow-folk-card"
        >
          {/* Doodle decorations */}
          <DoodleLayer />

          {/* Header with title */}
          <div className="mb-12 text-center space-y-6 relative z-10">
            <div className="flex items-center justify-center gap-4">
              {isEditingTitle ? (
                <div className="flex items-center gap-3">
                  <Input
                    value={titleValue}
                    onChange={(e) => setTitleValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleTitleSave();
                      } else if (e.key === "Escape") {
                        setTitleValue(card.title);
                        setIsEditingTitle(false);
                      }
                    }}
                    className="text-4xl md:text-6xl font-black text-center max-w-md border-[3px] border-ink rounded-[20px] text-ink uppercase"
                    style={{ backgroundColor: '#F4B83F' }}
                    autoFocus
                  />
                  <Button
                    onClick={handleTitleSave}
                    size="icon"
                    className="rounded-full border-[3px] border-ink h-14 w-14 text-paper"
                    style={{ backgroundColor: '#E54B01' }}
                  >
                    <Check className="w-7 h-7" strokeWidth={3} />
                  </Button>
                </div>
              ) : (
                <>
                  <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tight text-ink">
                    {card.title}
                  </h1>
                  <button
                    onClick={() => setIsEditingTitle(true)}
                    className="transition-colors hover:scale-110"
                    style={{ color: '#E54B01' }}
                  >
                    <Edit2 className="w-7 h-7" strokeWidth={3} />
                  </button>
                </>
              )}
            </div>

            {/* Decorative line */}
            <div className="flex justify-center">
              <svg width="160" height="6" viewBox="0 0 160 6">
                <path d="M 0 3 Q 40 0, 80 3 T 160 3" stroke="#BC94AF" strokeWidth="4" fill="none" strokeLinecap="round" />
              </svg>
            </div>

            {/* Instructions Section */}
            <div className="mt-8 max-w-2xl mx-auto bg-paper/50 border-[3px] border-ink rounded-[20px] p-6 md:p-8">
              <h3 className="text-2xl md:text-3xl font-black uppercase text-ink mb-4 tracking-tight text-center">
                how to play
              </h3>
              <div className="space-y-3">
                <div className="grid grid-cols-[24px_1fr] gap-3 items-start">
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="#F4B83F">
                    <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
                  </svg>
                  <p className="text-base md:text-lg font-bold text-ink lowercase leading-relaxed text-left">
                    drop in 25 <span className="font-black italic">short</span> goals. keep it short + sweet.
                  </p>
                </div>
                <div className="grid grid-cols-[24px_1fr] gap-3 items-start">
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="#BC94AF" strokeWidth="3">
                    <rect x="3" y="3" width="18" height="18" rx="4" />
                    <path d="M 8 12 L 11 15 L 16 9" />
                  </svg>
                  <p className="text-base md:text-lg font-bold text-ink lowercase leading-relaxed text-left">
                    click a square for the backstory + to add progress pics.
                  </p>
                </div>
                <div className="grid grid-cols-[24px_1fr] gap-3 items-start">
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="#E54B01">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M 7 12 L 10 15 L 17 8" fill="none" stroke="#F4F0E6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <p className="text-base md:text-lg font-bold text-ink lowercase leading-relaxed text-left">
                    do the thing → mark it <span className="font-black uppercase">done</span>. (we&rsquo;re celebrating accordingly.)
                  </p>
                </div>
                <div className="grid grid-cols-[24px_1fr] gap-3 items-start">
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="#C46C46" strokeWidth="3">
                    <path d="M 4 16 L 4 20 L 20 20 L 20 16" />
                    <path d="M 12 4 L 12 16 M 8 12 L 12 16 L 16 12" />
                  </svg>
                  <p className="text-base md:text-lg font-bold text-ink lowercase leading-relaxed text-left">
                  accountability loves company.<br />
                  drop your bingo card in the group chat.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bingo Grid - Whimsical Charm Palette */}
          <div>
            <h3 className="text-2xl font-black uppercase text-paper text-center mb-6 tracking-tight">
              2026 Bingo
            </h3>
            <BingoGrid
              cardId={card.id}
              cells={card.cells}
              onCellClick={setSelectedCell}
              paletteKey="option6"
            />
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

        {/* Instructions below poster */}
        <div className="mt-12 text-center space-y-6">
          <ShareButton cardTitle={card.title} cardRef={cardRef} />
          
          <p className="font-black text-xl uppercase text-paper tracking-wide">
            click any square to edit!
          </p>
          <p className="text-base font-bold lowercase" style={{ color: "#BC94AF" }}>
            type directly or click for details ✨
          </p>
        </div>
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
    </div>
  );
}

