"use client";

import Link from "next/link";
import { ArrowRight, Calendar, Sparkles } from "lucide-react";
import type { PreviousBingoBoard } from "@/lib/hooks/use-bingo";

interface PreviousBoardsListProps {
  activeYear: number;
  boards: PreviousBingoBoard[];
}

export function PreviousBoardsList({ activeYear, boards }: PreviousBoardsListProps) {
  if (boards.length === 0) {
    return (
      <div className="bg-paper border-[3px] border-ink rounded-[20px] p-6 sm:p-8 text-center space-y-4 shadow-folk-button">
        <div className="flex justify-center">
          <div className="w-14 h-14 bg-[#F4B83F] border-[3px] border-ink rounded-full flex items-center justify-center shadow-folk-cell">
            <Calendar className="w-7 h-7 text-ink" strokeWidth={2.5} />
          </div>
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-black lowercase text-ink">
            no previous boards yet
          </h2>
          <p className="text-sm sm:text-base font-bold lowercase text-ink/70 max-w-md mx-auto">
            your {activeYear} board is your first one! past years will live here automatically when
            each new year begins.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/your-bingo"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#E54B01] hover:brightness-110 text-paper font-black text-sm sm:text-base lowercase rounded-full px-6 py-3 border-[3px] border-ink shadow-folk-button transition-all"
          >
            <Sparkles className="w-4 h-4" strokeWidth={3} />
            back to {activeYear} board
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {boards.map((board) => (
        <Link
          key={board.id}
          href={`/your-bingo/previous/${board.id}`}
          className="block bg-paper border-[3px] border-ink rounded-[20px] p-5 sm:p-6 shadow-folk-button hover:scale-[1.01] active:scale-[0.99] transition-all"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4B83F] border-[2px] border-ink text-xs font-black lowercase text-ink">
                  {board.year}
                </span>
                <span className="text-xs font-bold lowercase text-ink/55">read-only archive</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black lowercase text-ink truncate">
                {board.title.toLowerCase()}
              </h2>

              <p className="text-sm font-bold lowercase text-ink/75">
                <span className="font-black text-[#E54B01]">{board.filledCells}</span>/
                {board.totalGoals} goals ·{" "}
                <span className="font-black text-[#C46C46]">{board.completedCells}</span> done
              </p>
            </div>

            <span className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#BC94AF] text-paper font-black text-sm lowercase border-[2px] border-ink shadow-folk-cell flex-shrink-0">
              <span className="hidden sm:inline">view board</span>
              <ArrowRight className="w-4 h-4" strokeWidth={3} />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
