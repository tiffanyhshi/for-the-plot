"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BingoCell } from "@/lib/hooks/use-bingo";
import { ProgressUpdatesSection } from "./progress-updates-section";
import { ProgressUpdateExpanded } from "./progress-update-expanded";
import type { ProgressUpdate } from "@/lib/hooks/use-progress-updates";

interface CellViewModalProps {
  cell: BingoCell | null;
  isOpen: boolean;
  onClose: () => void;
}

export function CellViewModal({ cell, isOpen, onClose }: CellViewModalProps) {
  const isFreeSpace = cell?.index === 12;
  const [expandedUpdate, setExpandedUpdate] = useState<ProgressUpdate | null>(null);

  if (!cell) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl h-[70vh] max-h-[70vh] bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal p-0 flex flex-col overflow-hidden relative">
        <div className="p-6 pb-4">
          <DialogHeader>
            <DialogTitle>
              <div className="text-3xl font-black text-ink tracking-tight uppercase">
                {isFreeSpace ? "🎁 free space" : cell.label || "untitled goal"}
              </div>
            </DialogTitle>
          </DialogHeader>
        </div>

        {/* Free Space Notice */}
        {isFreeSpace && (
          <div className="px-6">
            <div className="bg-[#FBADDD]/20 border-[3px] border-[#FBADDD] rounded-[18px] p-4 sm:p-6">
              <p className="text-base sm:text-lg font-black text-ink lowercase text-center leading-relaxed">
                this is the free space! 🎁
              </p>
            </div>
          </div>
        )}

        {/* Progress Updates Section - fills remaining space */}
        {!isFreeSpace && (
          <div className="flex-1 relative overflow-hidden px-6 pb-6">
            <ProgressUpdatesSection
              cellId={cell.id}
              cellLabel={cell.label || ""}
              isOwner={false}
              onExpand={setExpandedUpdate}
            />
          </div>
        )}

        {/* Close Button */}
        {isFreeSpace && (
          <div className="flex gap-3 p-6 pt-4 border-t-2 border-ink/10">
            <Button
              variant="outline"
              onClick={onClose}
              className="w-full border-[3px] border-ink rounded-full font-bold text-base uppercase px-6 py-5 hover:bg-paper/80"
            >
              Close
            </Button>
          </div>
        )}

        {/* Expanded Progress Update - Overlays entire modal */}
        {expandedUpdate && (
          <div className="absolute inset-0 z-50 animate-in slide-in-from-right duration-300">
            <ProgressUpdateExpanded
              update={expandedUpdate}
              isOpen={true}
              onClose={() => setExpandedUpdate(null)}
              onBack={() => setExpandedUpdate(null)}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
