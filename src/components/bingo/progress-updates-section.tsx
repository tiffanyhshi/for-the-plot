"use client";

import { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProgressUpdates } from "@/lib/hooks/use-progress-updates";
import { ProgressUpdateMiniCard } from "./progress-update-mini-card";
import { ProgressUpdateExpanded } from "./progress-update-expanded";
import { ProgressUpdateComposer } from "./progress-update-composer";
import type { ProgressUpdate } from "@/lib/hooks/use-progress-updates";

interface ProgressUpdatesSectionProps {
  cellId: string;
  cellLabel: string;
  isOwner: boolean;
  onMarkAsComplete?: () => Promise<void>;
  onExpand?: (update: ProgressUpdate) => void;
  showCount?: boolean;
}

export function ProgressUpdatesSection({
  cellId,
  cellLabel,
  isOwner,
  onMarkAsComplete,
  onExpand,
  showCount = true,
}: ProgressUpdatesSectionProps) {
  const [showComposer, setShowComposer] = useState(false);
  const [expandedUpdate, setExpandedUpdate] = useState<ProgressUpdate | null>(null);

  const { data, isLoading, refetch } = useProgressUpdates(cellId);

  const progressUpdates = data?.progressUpdates || [];
  const hasMore = data?.hasMore || false;

  const handleLoadMore = async () => {
    // TODO: Implement cursor-based pagination
    // For now, just refetch
    await refetch();
  };

  const handleExpand = (update: ProgressUpdate) => {
    if (onExpand) {
      onExpand(update);
    } else {
      setExpandedUpdate(update);
    }
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <label className="block text-xs font-black text-ink tracking-widest uppercase">
            Progress Updates
          </label>
          {showCount && (
            <p className="text-[10px] font-bold lowercase text-ink/60 mt-0.5 tracking-normal">
              {progressUpdates.length > 0
                ? `${progressUpdates.length} update${progressUpdates.length === 1 ? "" : "s"}`
                : "no updates yet"}
            </p>
          )}
        </div>

        {isOwner && (
          <Button
            onClick={() => setShowComposer(true)}
            size="sm"
            className="text-paper font-black text-xs uppercase px-3 py-2 rounded-full border-[2px] border-ink shadow-folk-cell"
            style={{ backgroundColor: "#E54B01" }}
          >
            <Plus className="w-4 h-4 mr-1" strokeWidth={3} />
            add update
          </Button>
        )}
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-ink/40 animate-spin" />
        </div>
      )}

      {/* Empty state */}
      {!isLoading && progressUpdates.length === 0 && (
        <div className="text-center py-8 px-4 bg-ink/5 rounded-[16px] border-[2px] border-dashed border-ink/20">
          <p className="text-sm font-bold text-ink/60 lowercase">
            {isOwner
              ? "share your progress! add photos and updates here."
              : "no progress updates yet."}
          </p>
        </div>
      )}

      {/* Updates list */}
      {!isLoading && progressUpdates.length > 0 && (
        <div className="space-y-3">
          {progressUpdates.map((update) => (
            <ProgressUpdateMiniCard
              key={update.id}
              update={update}
              onClick={() => handleExpand(update)}
            />
          ))}

          {/* Load more button */}
          {hasMore && (
            <Button
              onClick={handleLoadMore}
              variant="outline"
              className="w-full border-[2px] border-ink/20 rounded-full font-bold text-sm lowercase py-3 hover:bg-ink/5"
            >
              load more
            </Button>
          )}
        </div>
      )}

      {/* Composer modal */}
      {isOwner && (
        <ProgressUpdateComposer
          cellId={cellId}
          cellLabel={cellLabel}
          isOpen={showComposer}
          onClose={() => setShowComposer(false)}
          onSuccess={() => refetch()}
          onMarkAsComplete={onMarkAsComplete}
        />
      )}

      {/* Expanded view modal */}
      {expandedUpdate && (
        <ProgressUpdateExpanded
          update={expandedUpdate}
          isOpen={true}
          onClose={() => setExpandedUpdate(null)}
        />
      )}
    </div>
  );
}
