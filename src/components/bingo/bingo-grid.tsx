"use client";

import { BingoCell as BingoCellType } from "@/lib/hooks/use-bingo";
import { BingoCell } from "./bingo-cell";
import { assignCellColors, getCellCornerVariant, verifyAdjacentConstraint, PaletteKey } from "@/lib/bingoColors";
import { useEffect } from "react";

interface BingoGridProps {
  cardId: string;
  cells: BingoCellType[];
  onCellClick: (cell: BingoCellType) => void;
  onCellQuickUpdate: (cellId: string, label: string) => void;
  paletteKey?: PaletteKey;
}

export function BingoGrid({
  cardId,
  cells,
  onCellClick,
  onCellQuickUpdate,
  paletteKey = 'option1',
}: BingoGridProps) {
  // Assign colors deterministically based on cardId and palette
  const cellColors = assignCellColors(cardId, paletteKey);

  // Verify adjacency constraint in development
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      const isValid = verifyAdjacentConstraint(cellColors);
      if (isValid) {
        console.log(`✅ Cell color adjacency constraint satisfied (${paletteKey})`);
      } else {
        console.error(`❌ Cell color adjacency constraint violated! (${paletteKey})`);
      }
    }
  }, [cellColors, paletteKey]);

  return (
    <div className="grid grid-cols-5 gap-2.5 md:gap-3 w-full max-w-3xl mx-auto p-8 md:p-10
                    bg-paper border-[4px] border-ink rounded-[28px] shadow-folk-card">
      {cells.map((cell, index) => (
        <BingoCell
          key={cell.id}
          cell={cell}
          cellColor={cellColors[index]}
          cornerVariant={getCellCornerVariant(cardId, index)}
          onClick={() => onCellClick(cell)}
          onQuickUpdate={(label) => onCellQuickUpdate(cell.id, label)}
        />
      ))}
    </div>
  );
}

