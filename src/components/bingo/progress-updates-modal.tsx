"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ProgressUpdatesSection } from "./progress-updates-section";
import { ProgressUpdateExpanded } from "./progress-update-expanded";
import type { ProgressUpdate } from "@/lib/hooks/use-progress-updates";
import Link from "next/link";

interface ProgressUpdatesModalProps {
  cellId: string;
  cellLabel: string;
  actorUsername: string;
  isOpen: boolean;
  onClose: () => void;
}

export function ProgressUpdatesModal({
  cellId,
  cellLabel,
  actorUsername,
  isOpen,
  onClose,
}: ProgressUpdatesModalProps) {
  const [expandedUpdate, setExpandedUpdate] = useState<ProgressUpdate | null>(null);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal p-0 flex flex-col overflow-hidden relative">
        {/* Header */}
        <div className="p-6 pb-4 border-b-[3px] border-ink/10">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-black text-ink tracking-tight uppercase">
                {cellLabel || "goal"}
              </h2>
              <p className="text-sm font-bold text-ink/60 lowercase mt-1">
                by{" "}
                <Link href={`/bingo/${actorUsername}`} className="text-[#E54B01] hover:underline">
                  @{actorUsername}
                </Link>
              </p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-ink/5 rounded-full transition">
              <X className="w-5 h-5 text-ink" strokeWidth={3} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <ProgressUpdatesSection
            cellId={cellId}
            cellLabel={cellLabel}
            isOwner={false}
            onExpand={setExpandedUpdate}
            showCount={true}
          />
        </div>

        {/* Expanded Progress Update - Overlays entire modal */}
        {expandedUpdate && (
          <div className="absolute inset-0 z-50 bg-paper animate-in slide-in-from-right duration-300">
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
