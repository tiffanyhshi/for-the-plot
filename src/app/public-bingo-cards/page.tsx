"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { publicBingoCards } from "@/lib/publicBingoCards";
import { BingoGrid } from "@/components/bingo/bingo-grid";

export default function PublicBingoCardsPage() {
  return (
    <div className="min-h-screen bg-ink p-3 sm:p-4 md:p-8 flex flex-col items-center">
      {/* Header */}
      <div className="w-full max-w-6xl mb-8 md:mb-12">
        <div className="flex items-center justify-center gap-2 sm:gap-4 mb-4">
          <Sparkles className="w-6 h-6 sm:w-8 h-8 text-paper" strokeWidth={3} />
          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-black uppercase text-paper tracking-tight text-center"
            style={{ fontFamily: "inherit" }}
          >
            public bingo cards
          </h1>
        </div>
        <p className="text-center text-lg sm:text-xl md:text-2xl font-black lowercase text-paper/80">
          borrow ideas. 
        </p>
        <p className="text-center text-sm sm:text-base font-bold lowercase text-paper/60 mt-2">
          click any card to see it bigger
        </p>
      </div>

      {/* Cards Grid */}
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 mb-8">
        {publicBingoCards.map((card) => {
          // Convert the sparse cells array to a full 25-cell array
          const fullCells = Array.from({ length: 25 }, (_, i) => {
            const cellData = card.cells.find((c) => c.index === i);
            return {
              id: `${card.id}-cell-${i}`,
              index: i,
              label: cellData?.label || "",
              description: null,
              completedAt: null,
              completionNote: null,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              cardId: card.id,
              imageId: null,
              progressImages: [],
              image: null,
            };
          });

          return (
            <Link
              key={card.id}
              href={`/public-bingo-cards/${card.id}`}
              className="bg-paper rounded-[20px] sm:rounded-[28px] border-[3px] sm:border-[4px] border-ink shadow-folk-button p-4 sm:p-6 hover:shadow-lg hover:scale-[1.01] transition-all duration-150 cursor-pointer block"
            >
              {/* Card Header */}
              <div className="mb-4 sm:mb-6">
                <h2 className="text-2xl sm:text-3xl font-black uppercase text-ink tracking-tight mb-2">
                  {card.title}
                </h2>
                <p className="text-sm sm:text-base font-bold lowercase text-ink/60 mb-2">
                  by @{card.author.username}
                </p>
                <div className="flex flex-wrap gap-2">
                  {card.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs sm:text-sm font-bold lowercase px-2 py-1 rounded-lg border-[2px] border-ink"
                      style={{ backgroundColor: "#F4B83F", color: "#121313" }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Mini Bingo Grid */}
              <BingoGrid
                cardId={card.id}
                cells={fullCells}
                readOnly={true}
              />
            </Link>
          );
        })}
      </div>

      {/* Back Link */}
      <Link
        href="/your-bingo"
        className="text-lg sm:text-xl font-black lowercase text-paper hover:underline mb-8"
      >
        ← back to your bingo
      </Link>
    </div>
  );
}

