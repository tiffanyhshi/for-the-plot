"use client";

import { BingoCell as BingoCellType } from "@/lib/hooks/use-bingo";
import { BingoCell } from "./bingo-cell";
import {
  assignCellColors,
  getCellCornerVariant,
  verifyAdjacentConstraint,
  PaletteKey,
} from "@/lib/bingoColors";
import { useEffect } from "react";

interface BingoGridProps {
  cardId: string;
  cells: BingoCellType[];
  onCellClick?: (cell: BingoCellType) => void;
  paletteKey?: PaletteKey;
  showEditIcon?: boolean;
  readOnly?: boolean;
}

export function BingoGrid({
  cardId,
  cells,
  onCellClick,
  paletteKey = "option6",
  showEditIcon = true,
  readOnly = false,
}: BingoGridProps) {
  // Assign colors deterministically based on cardId and palette
  const cellColors = assignCellColors(cardId, paletteKey);

  // Verify adjacency constraint in development
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      const isValid = verifyAdjacentConstraint(cellColors);
      if (isValid) {
        console.log(`✅ Cell color adjacency constraint satisfied (${paletteKey})`);
      } else {
        console.error(`❌ Cell color adjacency constraint violated! (${paletteKey})`);
      }
    }
  }, [cellColors, paletteKey]);

  return (
    <div
      className="grid grid-cols-5 gap-1.5 sm:gap-2.5 md:gap-3 w-full max-w-3xl mx-auto p-4 sm:p-6 md:p-8 lg:p-10
                    bg-paper border-[3px] sm:border-[4px] border-ink rounded-[18px] sm:rounded-[24px] md:rounded-[28px] shadow-folk-card"
    >
      {cells.map((cell, index) => (
        <BingoCell
          key={cell.id}
          cell={cell}
          cellColor={cellColors[index]}
          cornerVariant={getCellCornerVariant(cardId, index)}
          onClick={onCellClick ? () => onCellClick(cell) : undefined}
          showEditIcon={showEditIcon}
          readOnly={readOnly}
        />
      ))}
    </div>
  );
}
