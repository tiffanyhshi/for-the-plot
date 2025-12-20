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
      <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-100 to-orange-100 dark:from-purple-950 dark:via-pink-950 dark:to-orange-950 flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="w-16 h-16 bg-white dark:bg-gray-900 border-4 border-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <RefreshCw className="w-8 h-8 animate-spin text-purple-500" />
          </div>
          <p className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            Loading your bingo card...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-100 to-orange-100 dark:from-purple-950 dark:via-pink-950 dark:to-orange-950 flex items-center justify-center p-6">
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 max-w-md text-center border-2 border-red-300">
          <p className="text-red-600 font-bold text-lg mb-4">
            Failed to load bingo card
          </p>
          <p className="text-gray-600 dark:text-gray-400">
            Please try refreshing the page
          </p>
        </div>
      </div>
    );
  }

  if (!card) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-100 to-orange-100 dark:from-purple-950 dark:via-pink-950 dark:to-orange-950">
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-5xl">
        {/* Header */}
        <div className="mb-8 md:mb-12 text-center space-y-6">
          {/* Title */}
          <div className="flex items-center justify-center gap-3">
            {isEditingTitle ? (
              <div className="flex items-center gap-2">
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
                  className="text-3xl md:text-5xl font-black text-center max-w-md"
                  autoFocus
                />
                <Button
                  onClick={handleTitleSave}
                  size="icon"
                  className="bg-green-500 hover:bg-green-600"
                >
                  <Check className="w-5 h-5" />
                </Button>
              </div>
            ) : (
              <>
                <h1 className="text-4xl md:text-6xl font-black bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                  {card.title}
                </h1>
                <button
                  onClick={() => setIsEditingTitle(true)}
                  className="text-purple-500 hover:text-purple-600 transition"
                >
                  <Edit2 className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          {/* Share Button */}
          <div>
            <ShareButton cardTitle={card.title} cardRef={cardRef} />
          </div>
        </div>

        {/* Export Container */}
        <div
          ref={cardRef}
          className="bg-gradient-to-br from-white to-purple-50 dark:from-gray-900 dark:to-purple-950 
                     rounded-3xl p-6 md:p-10 shadow-2xl border-4 border-purple-300 dark:border-purple-700"
        >
          {/* Card Title (for export) */}
          <h2 className="text-3xl md:text-4xl font-black text-center mb-6 md:mb-8 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            {card.title}
          </h2>

          {/* Grid */}
          <BingoGrid
            cells={card.cells}
            onCellClick={setSelectedCell}
            onCellQuickUpdate={handleCellQuickUpdate}
          />
        </div>

        {/* Instructions */}
        <div className="mt-8 text-center text-gray-600 dark:text-gray-400 space-y-2">
          <p className="font-bold text-lg">
            ✨ Click any square to add details and images!
          </p>
          <p className="text-sm">
            Type directly in each cell (24 char max) or click for more options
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

