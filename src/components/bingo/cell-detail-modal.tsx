"use client";

import { useState, useEffect } from "react";
import { Save, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BingoCell } from "@/lib/hooks/use-bingo";
import { toast } from "sonner";
import { ProgressUpdatesSection } from "./progress-updates-section";
import { ProgressUpdateExpanded } from "./progress-update-expanded";
import type { ProgressUpdate } from "@/lib/hooks/use-progress-updates";

interface CellDetailModalProps {
  cell: BingoCell | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updates: {
    label?: string;
    description?: string;
    completedAt?: string | null;
  }) => Promise<void>;
  // Legacy props - kept for backward compatibility but no longer used
  onCreateCellImage?: (
    cellId: string,
    data: { url: string; objectKey?: string; thumbnailUrl?: string; alt?: string },
  ) => Promise<void>;
  onDeleteCellImage?: (cellId: string, imageId: string) => Promise<void>;
  onShowCelebration?: () => void; // Legacy - no longer used
  isOwner?: boolean; // Defaults to true for backward compatibility
}

export function CellDetailModal({
  cell,
  isOpen,
  onClose,
  onSave,
  isOwner = true,
}: CellDetailModalProps) {
  const [label, setLabel] = useState("");
  const [description, setDescription] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [expandedUpdate, setExpandedUpdate] = useState<ProgressUpdate | null>(null);

  // Update local state when cell changes
  useEffect(() => {
    if (cell) {
      setLabel(cell.label || "");
      setDescription(cell.description || "");
    }
  }, [cell]);

  // Count words (split by space or hyphen)
  const words = label
    .trim()
    .split(/[\s-]+/)
    .filter((w) => w);
  const wordCount = words.length;
  const isWithinLimit = wordCount <= 3;

  const handleSave = async () => {
    if (!cell) return;

    setIsSaving(true);
    try {
      const updates: {
        label?: string;
        description?: string;
      } = {};

      if (label !== cell.label) {
        updates.label = label;
      }
      if (description !== cell.description) {
        updates.description = description || "";
      }

      try {
        await onSave(updates);
        toast.success("saved!");
        onClose();
      } catch (error) {
        const message = error instanceof Error ? error.message : "failed to save";
        toast.error(message);
      }
    } catch (error) {
      console.error("Error saving cell:", error);
      toast.error("Failed to save");
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkAsComplete = async () => {
    if (!cell) return;

    // Mark as complete
    await onSave({
      completedAt: new Date().toISOString(),
    });
  };

  const descCharsRemaining = 280 - description.length;
  const isFreeSpace = cell?.index === 12;

  if (!cell) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal p-0 flex flex-col overflow-hidden relative">
        <div className="p-6 pb-4">
          <DialogHeader>
            <DialogTitle>
              <div className="text-3xl font-black text-ink tracking-tight uppercase">
                {isFreeSpace ? "🎁 free space" : "✨ edit goal"}
              </div>
            </DialogTitle>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-6">
          <div className="space-y-6 pb-6">
            {/* Free Space Notice */}
            {isFreeSpace && (
              <div className="bg-[#FBADDD]/20 border-[3px] border-[#FBADDD] rounded-[18px] p-4 sm:p-6">
                <p className="text-base sm:text-lg font-black text-ink lowercase text-center leading-relaxed">
                  this is your free space! 🎁
                </p>
                <p className="text-sm sm:text-base font-bold text-ink lowercase text-center mt-2 leading-relaxed">
                  it&rsquo;s already marked as done.
                </p>
              </div>
            )}

            {/* Label */}
            <div>
              <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase flex items-center justify-between">
                <span>Goal Text</span>
                <span
                  className="text-[10px] font-bold lowercase tracking-normal"
                  style={{ color: "#BC94AF" }}
                >
                  friends can see this
                </span>
              </label>
              {isOwner ? (
                <>
                  <Input
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="e.g., 'Travel more', 'Read 20 books'"
                    disabled={isFreeSpace}
                    className={`font-black text-lg border-[3px] rounded-[18px] py-6 uppercase ${
                      !isWithinLimit ? "border-[#E54B01]" : "border-[#BC94AF]"
                    } focus:border-[#F4B83F] bg-white ${isFreeSpace ? "opacity-60 cursor-not-allowed" : ""}`}
                  />
                  {!isFreeSpace && (
                    <div className="flex justify-between items-end mt-2">
                      <p className="text-xs font-bold lowercase text-ink/60">
                        small words, big energy. keep it snack-sized.
                      </p>
                      <p
                        className={`text-xs font-black uppercase whitespace-nowrap ml-4 ${!isWithinLimit ? "text-[#E54B01]" : "text-ink/60"}`}
                      >
                        {isWithinLimit ? `${wordCount}/3 words` : `${wordCount} words (try 3 max)`}
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-2xl font-black uppercase text-ink tracking-tight">
                  {cell.label || "untitled goal"}
                </p>
              )}
            </div>

            {/* Description - only show for owner */}
            {isOwner && (
              <div>
                <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase flex items-center justify-between">
                  <span>Details {!isFreeSpace && "(optional)"}</span>
                  <span
                    className="text-[10px] font-bold lowercase tracking-normal"
                    style={{ color: "#C0BFCD" }}
                  >
                    private — just for you
                  </span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => {
                    if (e.target.value.length <= 280) {
                      setDescription(e.target.value);
                    }
                  }}
                  placeholder="tell us more about this goal"
                  rows={4}
                  disabled={isFreeSpace}
                  className={`w-full rounded-[18px] border-[3px] px-5 py-4 text-base resize-none font-bold text-ink lowercase ${
                    descCharsRemaining < 20 ? "border-[#E54B01]" : "border-[#BC94AF]"
                  } focus:outline-none focus:border-[#F4B83F] bg-white ${isFreeSpace ? "opacity-60 cursor-not-allowed" : ""}`}
                />
                {!isFreeSpace && (
                  <p
                    className={`text-xs mt-2 text-right font-black uppercase ${descCharsRemaining < 20 ? "text-[#E54B01]" : "text-ink/60"}`}
                  >
                    {descCharsRemaining} left
                  </p>
                )}
              </div>
            )}

            {/* Progress Updates Section */}
            {!isFreeSpace && (
              <div className="relative">
                <ProgressUpdatesSection
                  cellId={cell.id}
                  cellLabel={cell.label || ""}
                  isOwner={isOwner}
                  onMarkAsComplete={isOwner && !cell.completedAt ? handleMarkAsComplete : undefined}
                  onExpand={setExpandedUpdate}
                />
              </div>
            )}
          </div>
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

        <div className="px-6 pb-6">
          {/* Actions */}
          {isOwner ? (
            <div className="flex gap-3 pt-4 border-t-2 border-ink/10">
              <Button
                variant="outline"
                onClick={onClose}
                disabled={isSaving}
                className="flex-1 border-[3px] border-ink rounded-full font-bold text-base uppercase px-6 py-5 hover:bg-paper/80"
              >
                {isFreeSpace ? "Close" : "Cancel"}
              </Button>
              {!isFreeSpace && (
                <Button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex-1 text-paper font-black text-base uppercase px-8 py-5 rounded-full border-[3px] border-ink shadow-folk-cell"
                  style={{
                    backgroundColor: "#E54B01",
                  }}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" strokeWidth={3} />
                      saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-5 h-5 mr-2" strokeWidth={3} />
                      save
                    </>
                  )}
                </Button>
              )}
            </div>
          ) : (
            <div className="flex gap-3 pt-4 border-t-2 border-ink/10">
              <Button
                variant="outline"
                onClick={onClose}
                className="w-full border-[3px] border-ink rounded-full font-bold text-base uppercase px-6 py-5 hover:bg-paper/80"
              >
                Close
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
