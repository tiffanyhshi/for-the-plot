"use client";

import { useState, useEffect } from "react";
import { CheckCircle2, Globe, Loader2, Lock, Pencil, Trash2, Users, X } from "lucide-react";
import { toast } from "sonner";
import type { FeedItem } from "@/lib/hooks/use-feed";
import { useDeleteFeedEntry, useUpdateFeedEntry } from "@/lib/hooks/use-feed-item-actions";

interface FeedItemActionSheetProps {
  item: FeedItem;
  isOpen: boolean;
  onClose: () => void;
}

export function FeedItemActionSheet({ item, isOpen, onClose }: FeedItemActionSheetProps) {
  const targetType =
    item.targetType ?? (item.type === "PROGRESS_UPDATE" ? "PROGRESS_UPDATE" : "FEED_ITEM");
  const isProgressUpdate = targetType === "PROGRESS_UPDATE";

  const [mode, setMode] = useState<"menu" | "edit" | "confirm-delete">("menu");
  const [draftText, setDraftText] = useState(
    isProgressUpdate ? (item.caption ?? "") : item.summary,
  );

  const updateMutation = useUpdateFeedEntry();
  const deleteMutation = useDeleteFeedEntry();
  const isBusy = updateMutation.isPending || deleteMutation.isPending;

  useEffect(() => {
    if (isOpen) {
      setMode("menu");
      setDraftText(isProgressUpdate ? (item.caption ?? "") : item.summary);
    }
  }, [isOpen, isProgressUpdate, item.caption, item.summary]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isBusy) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isBusy, onClose]);

  if (!isOpen) return null;

  const metadata = (item.metadata ?? {}) as {
    cellIds?: string[];
    cellLabels?: string[];
    completedCellIds?: string[];
  };
  const cellIds = Array.isArray(metadata.cellIds) ? metadata.cellIds : [];
  const cellLabels = Array.isArray(metadata.cellLabels) ? metadata.cellLabels : [];
  const completedCellIds = new Set(
    Array.isArray(metadata.completedCellIds) ? metadata.completedCellIds : [],
  );

  const canMarkSingleDone = Boolean(item.cellId) && !item.isFreeSpace && !item.cellCompletedAt;
  const multiGoalsToMark =
    !canMarkSingleDone && cellIds.length > 1
      ? cellIds
          .map((cellId, idx) => ({
            cellId,
            label: cellLabels[idx] || "goal",
          }))
          .filter((entry) => !completedCellIds.has(entry.cellId))
      : [];

  const currentVisibility: "PRIVATE" | "FRIENDS" | "EVERYONE" = isProgressUpdate
    ? (item.visibility ?? "FRIENDS")
    : item.isPublic === false
      ? "PRIVATE"
      : "EVERYONE";

  const currentVisibilityLabel = {
    PRIVATE: "private (only you)",
    FRIENDS: "friends only",
    EVERYONE: "public",
  }[currentVisibility];

  const handleMarkDone = async (cellId?: string) => {
    try {
      await updateMutation.mutateAsync({
        id: item.id,
        targetType,
        input: { action: "mark_done", ...(cellId ? { cellId } : {}) },
      });
      toast.success("marked as done!");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "couldn't mark as done");
    }
  };

  const handleVisibilityChange = async (nextVisibility: "PRIVATE" | "FRIENDS" | "EVERYONE") => {
    try {
      await updateMutation.mutateAsync({
        id: item.id,
        targetType,
        input: {
          action: "visibility_change",
          visibility: nextVisibility,
          isPublic: nextVisibility === "EVERYONE",
        },
      });
      const label =
        nextVisibility === "PRIVATE"
          ? "moved to private"
          : nextVisibility === "FRIENDS"
            ? "visible to friends only"
            : "made public";
      toast.success(label);
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "couldn't update visibility");
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateMutation.mutateAsync({
        id: item.id,
        targetType,
        input: isProgressUpdate
          ? { action: "edit", caption: draftText.trim() || null }
          : { action: "edit", summary: draftText.trim() },
      });
      toast.success("update saved!");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "couldn't save edit");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync({ id: item.id, targetType });
      toast.success("update deleted");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "couldn't delete update");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/70 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="edit feed update"
      onClick={() => {
        if (!isBusy) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-md bg-paper border-t-[4px] sm:border-[4px] border-ink rounded-t-[24px] sm:rounded-[24px] shadow-folk-modal p-5 sm:p-6 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] sm:pb-6 space-y-4 animate-in slide-in-from-bottom sm:fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center -mt-1 mb-1">
          <div className="w-10 h-1.5 rounded-full bg-ink/25" />
        </div>

        {/* Sheet header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-black lowercase text-ink">
              {mode === "edit"
                ? isProgressUpdate
                  ? "edit caption"
                  : "edit update"
                : mode === "confirm-delete"
                  ? "delete this update?"
                  : "edit update"}
            </h3>
            {mode === "menu" && (
              <p className="text-xs font-bold lowercase text-ink/60">
                currently: {currentVisibilityLabel}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="close"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full border-[2px] border-ink bg-white hover:bg-paper transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4 text-ink" strokeWidth={3} />
          </button>
        </div>

        {mode === "menu" && (
          <div className="space-y-2.5">
            {canMarkSingleDone && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleMarkDone()}
                className="w-full min-h-[44px] flex items-center gap-3 px-4 py-3 rounded-[16px] border-[3px] border-ink bg-[#F4B83F] hover:brightness-105 font-black text-sm sm:text-base lowercase text-ink shadow-folk-cell transition-all disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" strokeWidth={2.5} />
                mark as done
              </button>
            )}

            {multiGoalsToMark.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-black lowercase text-ink/60 px-1">
                  forgot to mark a goal done?
                </p>
                {multiGoalsToMark.map((goal) => (
                  <button
                    key={goal.cellId}
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleMarkDone(goal.cellId)}
                    className="w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-[16px] border-[2px] border-ink bg-[#F4B83F]/80 hover:bg-[#F4B83F] font-black text-sm lowercase text-ink shadow-folk-cell transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" strokeWidth={2.5} />
                    <span className="truncate">mark &lsquo;{goal.label}&rsquo; as done</span>
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={isBusy}
              onClick={() => setMode("edit")}
              className="w-full min-h-[44px] flex items-center gap-3 px-4 py-3 rounded-[16px] border-[3px] border-ink bg-white hover:bg-paper font-black text-sm sm:text-base lowercase text-ink shadow-folk-cell transition-all disabled:opacity-50 cursor-pointer"
            >
              <Pencil className="w-5 h-5 flex-shrink-0 text-[#C46C46]" strokeWidth={2.5} />
              {isProgressUpdate ? "edit caption" : "edit text"}
            </button>

            {currentVisibility !== "PRIVATE" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleVisibilityChange("PRIVATE")}
                className="w-full min-h-[44px] flex items-center gap-3 px-4 py-3 rounded-[16px] border-[3px] border-ink bg-white hover:bg-paper font-black text-sm sm:text-base lowercase text-ink shadow-folk-cell transition-all disabled:opacity-50 cursor-pointer"
              >
                <Lock className="w-5 h-5 flex-shrink-0 text-[#BC94AF]" strokeWidth={2.5} />
                make private
              </button>
            )}

            {isProgressUpdate && currentVisibility !== "FRIENDS" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleVisibilityChange("FRIENDS")}
                className="w-full min-h-[44px] flex items-center gap-3 px-4 py-3 rounded-[16px] border-[3px] border-ink bg-white hover:bg-paper font-black text-sm sm:text-base lowercase text-ink shadow-folk-cell transition-all disabled:opacity-50 cursor-pointer"
              >
                <Users className="w-5 h-5 flex-shrink-0 text-[#BC94AF]" strokeWidth={2.5} />
                friends only
              </button>
            )}

            {currentVisibility !== "EVERYONE" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleVisibilityChange("EVERYONE")}
                className="w-full min-h-[44px] flex items-center gap-3 px-4 py-3 rounded-[16px] border-[3px] border-ink bg-white hover:bg-paper font-black text-sm sm:text-base lowercase text-ink shadow-folk-cell transition-all disabled:opacity-50 cursor-pointer"
              >
                <Globe className="w-5 h-5 flex-shrink-0 text-[#A8B18A]" strokeWidth={2.5} />
                make public
              </button>
            )}

            <button
              type="button"
              disabled={isBusy}
              onClick={() => setMode("confirm-delete")}
              className="w-full min-h-[44px] flex items-center gap-3 px-4 py-3 rounded-[16px] border-[3px] border-ink bg-[#E54B01] hover:brightness-110 font-black text-sm sm:text-base lowercase text-paper shadow-folk-cell transition-all disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="w-5 h-5 flex-shrink-0" strokeWidth={2.5} />
              delete update
            </button>
          </div>
        )}

        {mode === "edit" && (
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <textarea
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              rows={3}
              maxLength={isProgressUpdate ? 500 : 200}
              placeholder={isProgressUpdate ? "write a caption..." : "update summary..."}
              className="w-full rounded-[14px] border-[3px] border-ink bg-white px-3.5 py-2.5 text-base font-bold lowercase text-ink placeholder:text-ink/40 focus:outline-none focus:border-[#E54B01] resize-none"
              style={{ fontSize: "16px" }}
            />
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setMode("menu")}
                className="flex-1 min-h-[44px] rounded-full border-[2px] border-ink bg-white font-black text-sm lowercase text-ink hover:bg-paper"
              >
                back
              </button>
              <button
                type="submit"
                disabled={isBusy || (!isProgressUpdate && !draftText.trim())}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border-[3px] border-ink bg-[#E54B01] font-black text-sm lowercase text-paper shadow-folk-cell disabled:opacity-50"
              >
                {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : "save"}
              </button>
            </div>
          </form>
        )}

        {mode === "confirm-delete" && (
          <div className="space-y-4">
            <p className="text-sm sm:text-base font-bold lowercase text-ink/80">
              this removes the update from your feed and everyone else&apos;s feed.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setMode("menu")}
                className="flex-1 min-h-[44px] rounded-full border-[2px] border-ink bg-white font-black text-sm lowercase text-ink hover:bg-paper"
              >
                keep it
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleDelete()}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border-[3px] border-ink bg-[#E54B01] font-black text-sm lowercase text-paper shadow-folk-cell disabled:opacity-50"
              >
                {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : "yes, delete"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
