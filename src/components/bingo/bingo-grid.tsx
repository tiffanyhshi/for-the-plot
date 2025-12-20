"use client";

import { BingoCell as BingoCellType } from "@/lib/hooks/use-bingo";
import { BingoCell } from "./bingo-cell";

interface BingoGridProps {
  cells: BingoCellType[];
  onCellClick: (cell: BingoCellType) => void;
  onCellQuickUpdate: (cellId: string, label: string) => void;
}

export function BingoGrid({
  cells,
  onCellClick,
  onCellQuickUpdate,
}: BingoGridProps) {
  return (
    <div className="grid grid-cols-5 gap-2 md:gap-3 w-full max-w-2xl mx-auto">
      {cells.map((cell) => (
        <BingoCell
          key={cell.id}
          cell={cell}
          onClick={() => onCellClick(cell)}
          onQuickUpdate={(label) => onCellQuickUpdate(cell.id, label)}
        />
      ))}
    </div>
  );
}

