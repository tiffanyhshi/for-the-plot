"use client";

import { BingoCell as BingoCellType } from "@/lib/hooks/use-bingo";
import { BingoCell } from "./bingo-cell";
import { assignCellColors, getCellCornerVariant, verifyAdjacentConstraint } from "@/lib/bingoColors";
import { useEffect } from "react";

interface BingoGridProps {
  cardId: string;
  cells: BingoCellType[];
  onCellClick: (cell: BingoCellType) => void;
  onCellQuickUpdate: (cellId: string, label: string) => void;
}

export function BingoGrid({
  cardId,
  cells,
  onCellClick,
  onCellQuickUpdate,
}: BingoGridProps) {
  // Assign colors deterministically based on cardId
  const cellColors = assignCellColors(cardId);

  // Verify adjacency constraint in development
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      const isValid = verifyAdjacentConstraint(cellColors);
      if (isValid) {
        console.log('✅ Cell color adjacency constraint satisfied');
      } else {
        console.error('❌ Cell color adjacency constraint violated!');
      }
    }
  }, [cellColors]);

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

