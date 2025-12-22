"use client";

import { Pencil } from "lucide-react";
import { BingoCell as BingoCellType } from "@/lib/hooks/use-bingo";
import { CellColor, CornerVariant } from "@/lib/bingoColors";

interface BingoCellProps {
  cell: BingoCellType;
  cellColor: CellColor;
  cornerVariant: CornerVariant;
  onClick: () => void;
  showEditIcon?: boolean;
}

export function BingoCell({ 
  cell, 
  cellColor, 
  cornerVariant,
  onClick,
  showEditIcon = true,
}: BingoCellProps) {

  return (
    <div
      onClick={onClick}
      style={{
        backgroundColor: cellColor.bg,
        borderColor: cellColor.border,
      }}
      className={`relative aspect-square
                 border-[3px] ${cornerVariant} p-5
                 hover:shadow-lg hover:scale-[1.02] hover:-translate-y-0.5
                 transition-all duration-150 cursor-pointer
                 flex flex-col items-center justify-center group shadow-folk-cell`}
    >
      {/* Background image if present */}
      {cell.image && (
        <div className={`absolute inset-0 opacity-15 group-hover:opacity-25 transition-opacity ${cornerVariant} overflow-hidden`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cell.image.url}
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Tiny sparkle if empty */}
      {!cell.label && (
        <div className="absolute top-2 right-2 opacity-30">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" className="text-ink">
            <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
          </svg>
        </div>
      )}

      {/* DONE stamp for completed goals */}
      {cell.completedAt && (
        <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center z-20 gap-2">
          <div 
            className="border-[3px] border-ink rounded-full w-16 h-16 md:w-20 md:h-20 flex items-center justify-center shadow-folk-button"
            style={{ transform: 'rotate(-8deg)', backgroundColor: '#E54B01' }}
          >
            <span className="text-paper font-black text-base md:text-xl uppercase tracking-tight">
              DONE
            </span>
          </div>
          {/* Sparkle next to stamp */}
          <svg className="absolute -top-2 -right-2 w-4 h-4" viewBox="0 0 24 24" fill="#FBADDD">
            <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
          </svg>
          {/* Cell label below stamp */}
          {cell.label && (
            <p 
              className="text-[10px] md:text-xs font-black uppercase tracking-wide text-center px-2 max-w-full break-words"
              style={{ color: cellColor.text }}
            >
              {cell.label}
            </p>
          )}
        </div>
      )}

      {/* Content */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center">
        <p
          style={{
            lineHeight: "1.3",
            color: cellColor.text,
          }}
          className="w-full text-center text-sm md:text-base font-black uppercase tracking-wide break-words px-2"
        >
          {cell.label || ""}
        </p>

        {/* Chunky pencil icon on hover */}
        {showEditIcon && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="bg-ink p-1.5 rounded-lg border-2 border-ink">
              <Pencil className="w-3 h-3 text-paper" strokeWidth={3} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

