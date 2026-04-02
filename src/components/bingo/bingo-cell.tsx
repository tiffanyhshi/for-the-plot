"use client";

import { Pencil } from "lucide-react";
import { BingoCell as BingoCellType } from "@/lib/hooks/use-bingo";
import { CellColor, CornerVariant } from "@/lib/bingoColors";

interface BingoCellProps {
  cell: BingoCellType;
  cellColor: CellColor;
  cornerVariant: CornerVariant;
  onClick?: () => void;
  showEditIcon?: boolean;
  readOnly?: boolean;
}

export function BingoCell({
  cell,
  cellColor,
  cornerVariant,
  onClick,
  showEditIcon = true,
  readOnly = false,
}: BingoCellProps) {
  // Dynamic font sizing based on text length - optimized for mobile
  const getTextSize = (text: string) => {
    const length = text.length;
    if (length === 0) return "text-[10px] sm:text-xs md:text-sm lg:text-base";
    if (length <= 8) return "text-[10px] sm:text-xs md:text-sm lg:text-base";
    if (length <= 12) return "text-[9px] sm:text-[11px] md:text-xs lg:text-sm"; // Reduced by 1px on mobile
    if (length <= 18) return "text-[8px] sm:text-[10px] md:text-[11px] lg:text-xs"; // Reduced by 1px on mobile
    return "text-[7px] sm:text-[9px] md:text-[10px] lg:text-[11px]";
  };

  // Truncate text with ellipsis - optimized for mobile
  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    // On very long text, use ellipsis
    return text.substring(0, maxLength - 1) + "…";
  };

  return (
    <div
      onClick={readOnly ? undefined : onClick}
      style={{
        backgroundColor: cellColor.bg,
        borderColor: cellColor.border,
      }}
      className={`relative aspect-square
                 border-[2px] sm:border-[3px] ${cornerVariant} p-1 sm:p-1.5 md:p-2
                 ${!readOnly ? "hover:shadow-lg hover:scale-[1.02] hover:-translate-y-0.5 cursor-pointer" : ""}
                 transition-all duration-150
                 flex flex-col items-center justify-center group shadow-folk-cell`}
    >
      {/* Background image if present */}
      {cell.image && (
        <div
          className={`absolute inset-0 opacity-15 group-hover:opacity-25 transition-opacity ${cornerVariant} overflow-hidden`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cell.image.url} alt="" className="w-full h-full object-cover" />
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
      {!readOnly && cell.completedAt && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-20">
          <div
            className="border-[2px] sm:border-[3px] border-ink rounded-full w-10 h-10 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 flex items-center justify-center"
            style={{
              transform: "rotate(-8deg) translate(-1.5px, -1.5px)",
              backgroundColor: "#E54B01",
              boxShadow: "3px 3px 0px 0px rgba(18, 19, 19, 1)",
            }}
          >
            <span className="text-paper font-black text-[10px] sm:text-sm md:text-base lg:text-xl uppercase tracking-tight">
              DONE
            </span>
          </div>
          {/* Sparkle next to stamp */}
          <svg
            className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 md:-top-2 md:-right-2 w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-4 md:h-4"
            viewBox="0 0 24 24"
            fill="#FBADDD"
          >
            <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
          </svg>
        </div>
      )}

      {/* Content */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center overflow-hidden">
        <p
          style={{
            lineHeight: "1.1",
            color: cellColor.text,
          }}
          className={`w-full text-center ${getTextSize(cell.label || "")} font-black uppercase tracking-wide px-0.5 ${cell.label && cell.label.length > 24 ? "truncate" : "break-words"}`}
        >
          {truncateText(cell.label || "", 30)}
        </p>

        {/* Chunky pencil icon on hover */}
        {!readOnly && showEditIcon && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="bg-ink p-1 sm:p-1.5 rounded-lg border-2 border-ink">
              <Pencil className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-paper" strokeWidth={3} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
