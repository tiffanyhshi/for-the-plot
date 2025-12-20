"use client";

import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/hooks/use-auth";
import {
  useActiveCard,
  useUpdateCard,
  useUpdateCell,
  useCreateImage,
  BingoCell as BingoCellType,
} from "@/lib/hooks/use-bingo";
import { BingoGrid } from "@/components/bingo/bingo-grid";
import { CellDetailModal } from "@/components/bingo/cell-detail-modal";
import { ShareButton } from "@/components/bingo/share-button";
import { DoodleLayer } from "@/components/bingo/doodle-layer";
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
  const createImageMutation = useCreateImage();

  const [showSignInModal, setShowSignInModal] = useState(false);
  const [selectedCell, setSelectedCell] = useState<BingoCellType | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState("");

  const cardRef = useRef<HTMLDivElement>(null);

  // Show sign-in modal if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setShowSignInModal(true);
    }
  }, [authLoading, isAuthenticated]);

  // Update title value when card loads
  useEffect(() => {
    if (card) {
      setTitleValue(card.title);
    }
  }, [card]);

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

  const handleCellQuickUpdate = async (cellId: string, label: string) => {
    try {
      await updateCellMutation.mutateAsync({
        cellId,
        updates: { label },
      });
    } catch (error) {
      console.error("Error updating cell:", error);
    }
  };

  const handleCellDetailSave = async (updates: {
    label?: string;
    description?: string;
    imageId?: string | null;
  }) => {
    if (!selectedCell) return;

    await updateCellMutation.mutateAsync({
      cellId: selectedCell.id,
      updates,
    });
  };

  const handleCreateImage = async (url: string) => {
    const result = await createImageMutation.mutateAsync({ url });
    return result;
  };

  // Loading state
  if (authLoading || cardLoading) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="w-20 h-20 bg-rust rounded-[18px] flex items-center justify-center mx-auto mb-6 border-[3px] border-ink animate-pulse shadow-folk-cell">
            <RefreshCw className="w-10 h-10 animate-spin text-paper" strokeWidth={3} />
          </div>
          <p className="text-2xl font-black uppercase tracking-wide text-paper">
            loading your bingo card...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center p-6">
        <div className="bg-paper rounded-[24px] p-10 max-w-md text-center border-[4px] border-rust shadow-folk-card">
          <p className="text-rust font-black text-3xl mb-4 uppercase">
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
    return null;
  }

  return (
    <div className="min-h-screen bg-ink relative overflow-hidden">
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
                    className="text-4xl md:text-6xl font-black text-center max-w-md border-[3px] border-ink rounded-[20px] bg-gold text-ink uppercase"
                    autoFocus
                  />
                  <Button
                    onClick={handleTitleSave}
                    size="icon"
                    className="bg-olive hover:bg-olive/90 rounded-full border-[3px] border-ink h-14 w-14 text-paper"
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
                    className="text-rust hover:text-rust/80 transition-colors hover:scale-110"
                  >
                    <Edit2 className="w-7 h-7" strokeWidth={3} />
                  </button>
                </>
              )}
            </div>

            {/* Decorative line */}
            <div className="flex justify-center">
              <svg width="160" height="6" viewBox="0 0 160 6">
                <path d="M 0 3 Q 40 0, 80 3 T 160 3" stroke="#6F7A3A" strokeWidth="4" fill="none" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Grid */}
          <div className="mb-12">
            <BingoGrid
              cardId={card.id}
              cells={card.cells}
              onCellClick={setSelectedCell}
              onCellQuickUpdate={handleCellQuickUpdate}
            />
          </div>

          {/* Footer decoration */}
          <div className="flex justify-center items-center gap-5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#D6A63B">
              <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
            </svg>
            <div className="w-3 h-3 bg-rust rounded-full" />
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#B24A34">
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
          <p className="text-base text-gold font-bold lowercase">
            type directly (24 chars) or click for details ✨
          </p>
        </div>
      </div>

      {/* Modals */}
      <CellDetailModal
        cell={selectedCell}
        isOpen={!!selectedCell}
        onClose={() => setSelectedCell(null)}
        onSave={handleCellDetailSave}
        onCreateImage={handleCreateImage}
      />

      <SignInModal
        isOpen={showSignInModal}
        onClose={() => setShowSignInModal(false)}
        title="Sign in to create your bingo card"
        description="Track your 2026 goals and resolutions with a fun bingo card!"
      />
    </div>
  );
}

