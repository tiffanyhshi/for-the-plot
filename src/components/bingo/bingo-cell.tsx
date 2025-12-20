"use client";

import { useState, useCallback, useEffect } from "react";
import { Pencil } from "lucide-react";
import { BingoCell as BingoCellType } from "@/lib/hooks/use-bingo";

interface BingoCellProps {
  cell: BingoCellType;
  onClick: () => void;
  onQuickUpdate: (label: string) => void;
}

export function BingoCell({ cell, onClick, onQuickUpdate }: BingoCellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [localLabel, setLocalLabel] = useState(cell.label);

  // Debounce updates
  useEffect(() => {
    if (localLabel !== cell.label) {
      const timeout = setTimeout(() => {
        onQuickUpdate(localLabel);
      }, 600);

      return () => clearTimeout(timeout);
    }
  }, [localLabel, cell.label, onQuickUpdate]);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      // Don't open modal if clicking inside the input
      if ((e.target as HTMLElement).tagName === "TEXTAREA") {
        return;
      }
      onClick();
    },
    [onClick],
  );

  return (
    <div
      onClick={handleClick}
      className="relative aspect-square bg-gradient-to-br from-white to-purple-50 dark:from-gray-900 dark:to-purple-950 
                 border-2 border-purple-300 dark:border-purple-700 rounded-2xl p-3 
                 hover:shadow-lg hover:scale-105 transition-all duration-200 cursor-pointer
                 flex flex-col items-center justify-center group overflow-hidden"
    >
      {/* Background image if present */}
      {cell.image && (
        <div className="absolute inset-0 opacity-20 group-hover:opacity-30 transition-opacity">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cell.image.url}
            alt=""
            className="w-full h-full object-cover rounded-2xl"
          />
        </div>
      )}

      {/* Content */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center">
        <textarea
          value={localLabel}
          onChange={(e) => {
            if (e.target.value.length <= 24) {
              setLocalLabel(e.target.value);
            }
          }}
          onFocus={() => setIsEditing(true)}
          onBlur={() => setIsEditing(false)}
          placeholder="Add goal..."
          maxLength={24}
          className="w-full h-full bg-transparent text-center text-sm md:text-base font-bold 
                   text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600
                   resize-none border-none outline-none focus:ring-0 overflow-hidden"
          style={{
            lineHeight: "1.3",
          }}
        />

        {/* Pencil icon on hover */}
        <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Pencil className="w-3 h-3 text-purple-500" />
        </div>

        {/* Description indicator */}
        {cell.description && (
          <div className="absolute top-2 right-2 w-2 h-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full" />
        )}
      </div>

      {/* Character limit warning */}
      {isEditing && localLabel.length >= 20 && (
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-xs font-bold text-orange-600 bg-white dark:bg-gray-900 px-2 py-1 rounded">
          {24 - localLabel.length}
        </div>
      )}
    </div>
  );
}

