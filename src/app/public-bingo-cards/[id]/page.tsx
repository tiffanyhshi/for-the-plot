"use client";

import { use } from "react";
import Link from "next/link";
import { publicBingoCards } from "@/lib/publicBingoCards";
import { BingoGrid } from "@/components/bingo/bingo-grid";
import { BingoPageHeader } from "@/components/bingo/bingo-page-header";
import { notFound } from "next/navigation";

export default function PublicBingoCardDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const card = publicBingoCards.find((c) => c.id === id);

  if (!card) {
    notFound();
  }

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

  // Calculate stats (excluding FREE space at index 12)
  const goalsSet = fullCells.filter((c) => c.index !== 12 && c.label.trim().length > 0).length;

  return (
    <div className="min-h-screen bg-ink relative overflow-hidden">
      {/* Main poster container */}
      <div className="container mx-auto px-3 sm:px-4 py-6 md:py-12 max-w-6xl relative z-10">
        {/* Centered Poster Frame */}
        <div className="bg-paper rounded-[20px] sm:rounded-[28px] p-4 sm:p-8 md:p-12 lg:p-16 relative border-[3px] sm:border-[4px] border-ink shadow-folk-card">
          {/* Header */}
          <BingoPageHeader username={card.author.username} />

          {/* Card Title */}
          <div className="flex items-center justify-center gap-3 sm:gap-4 mb-4 md:mb-6">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase text-ink tracking-tight text-center">
              {card.title}
            </h2>
          </div>

          {/* Author info */}
          <div className="text-center mb-4 md:mb-6">
            <p className="text-lg sm:text-xl font-black lowercase text-ink/80">
              by @{card.author.username}
            </p>
          </div>

          {/* Tags */}
          <div className="flex flex-wrap justify-center gap-2 mb-6 md:mb-8">
            {card.tags.map((tag) => (
              <span
                key={tag}
                className="text-sm sm:text-base font-bold lowercase px-3 py-1.5 rounded-lg border-[2px] sm:border-[3px] border-ink"
                style={{ backgroundColor: "#F4B83F", color: "#121313" }}
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Stats */}
          <div className="text-center mb-6 md:mb-8">
            <p className="text-lg sm:text-xl font-black lowercase text-ink">
              <span style={{ color: "#E54B01" }}>{goalsSet} goals</span>
            </p>
          </div>

          {/* Decorative line */}
          <div className="flex items-center justify-center mb-6 md:mb-8">
            <svg width="180" height="6" viewBox="0 0 180 6" fill="none">
              <path
                d="M2 3 Q45 1, 90 3 T178 3"
                stroke="#121313"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </div>

          {/* Bingo Grid */}
          <BingoGrid
            cardId={card.id}
            cells={fullCells}
            readOnly={true}
            showEditIcon={false}
          />

          {/* Back Link */}
          <div className="text-center mt-8 md:mt-12">
            <Link
              href="/public-bingo-cards"
              className="text-lg sm:text-xl font-black lowercase text-ink hover:underline inline-flex items-center gap-2"
            >
              ← back to all cards
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

