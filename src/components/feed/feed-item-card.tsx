"use client";

import { useState } from "react";
import {
  FeedItem,
  FeedComment,
  useAddComment,
  useToggleReaction,
  useFeedItemComments,
} from "@/lib/hooks/use-feed";
import { useAuth } from "@/lib/hooks/use-auth";
import { MessageCircle, Heart, User, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { parseMentionsForDisplay } from "@/lib/mentions";
import { ProgressUpdatesModal } from "@/components/bingo/progress-updates-modal";
import { ProgressUpdateExpanded } from "@/components/bingo/progress-update-expanded";
import type { ProgressUpdate } from "@/lib/hooks/use-progress-updates";

interface FeedItemCardProps {
  item: FeedItem;
}

// Helper to truncate caption with ellipsis
const MAX_CAPTION_LENGTH = 150;
function truncateCaption(caption: string): { text: string; isTruncated: boolean } {
  if (caption.length <= MAX_CAPTION_LENGTH) {
    return { text: caption, isTruncated: false };
  }
  return { text: caption.slice(0, MAX_CAPTION_LENGTH).trim() + "...", isTruncated: true };
}

export function FeedItemCard({ item }: FeedItemCardProps) {
  const [showAllComments, setShowAllComments] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const [commentBody, setCommentBody] = useState("");
  const [allComments, setAllComments] = useState<FeedComment[]>([]);
  const [showProgressUpdatesModal, setShowProgressUpdatesModal] = useState(false);
  const [expandedUpdate, setExpandedUpdate] = useState<ProgressUpdate | null>(null);
  const addCommentMutation = useAddComment();
  const toggleReactionMutation = useToggleReaction();
  const fetchCommentsMutation = useFeedItemComments(item.id, item.type);

  const handleToggleCongrats = async () => {
    try {
      await toggleReactionMutation.mutateAsync({ feedItemId: item.id, type: item.type });
    } catch {
      toast.error("Failed to react");
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim() || addCommentMutation.isPending) return;

    try {
      await addCommentMutation.mutateAsync({
        feedItemId: item.id,
        body: commentBody.trim(),
        type: item.type,
      });
      setCommentBody("");
      setShowComposer(false);
      toast.success("Comment added!");
    } catch {
      toast.error("Failed to add comment");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmitComment(e);
    }
  };

  const handleViewAllComments = async () => {
    try {
      const comments = await fetchCommentsMutation.mutateAsync();
      setAllComments(comments);
      setShowAllComments(true);
    } catch {
      toast.error("Failed to load comments");
    }
  };

  // Open the expanded progress update view
  const handleOpenExpandedView = () => {
    // Create a ProgressUpdate-like object from the feed item
    if (item.photos && item.photos.length > 0) {
      const progressUpdate: ProgressUpdate = {
        id: item.id,
        cellId: "", // Not needed for display
        actorId: item.actorId,
        caption: item.caption || null,
        type: (item.type as "PHOTOS_ADDED" | "COMPLETED") || "PHOTOS_ADDED",
        visibility: item.visibility || "FRIENDS",
        summary: item.summary,
        cellLabel: item.cellLabel || "",
        cardId: "", // Not needed for display
        createdAt: item.createdAt,
        actor: item.actor,
        photos: item.photos,
        comments: item.comments.map((c) => ({
          ...c,
          progressUpdateId: item.id,
        })),
        viewerHasCongratulated: item.viewerHasCongratulated,
        commentCount: item.commentCount,
        congratsCount: item.congratsCount,
      };
      setExpandedUpdate(progressUpdate);
    }
  };

  const commentsToShow = showAllComments ? allComments : item.comments;
  const hasMoreComments = item.commentCount > 2 && !showAllComments;

  // Extract cellLabels from metadata for GOAL_ADDED/GOAL_EDITED items
  const metadata = item.metadata as {
    cellLabels?: string[];
    cellIds?: string[];
  } | null;
  const cellLabels = metadata?.cellLabels || [];
  const cellIds = metadata?.cellIds || [];
  const isGoalEvent = item.type === "GOAL_ADDED" || item.type === "GOAL_EDITED";

  return (
    <div
      id={item.id}
      className="bg-paper border-[3px] border-ink rounded-[20px] p-4 sm:p-6 shadow-folk-button scroll-mt-24 transition-all"
    >
      {/* Header */}
      <div className="flex items-start gap-3 sm:gap-4 mb-3 sm:mb-4">
        {/* Avatar - clickable link to their bingo */}
        <Link
          href={`/bingo/${item.actor.username}`}
          className="w-10 h-10 sm:w-12 sm:h-12 bg-[#BC94AF] border-[2px] sm:border-[3px] border-ink rounded-full flex items-center justify-center overflow-hidden shadow-folk-button flex-shrink-0 hover:opacity-80 transition-opacity"
        >
          {item.actor.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.actor.image}
              alt={item.actor.username || "User"}
              className="w-full h-full object-cover"
            />
          ) : (
            <User className="w-5 h-5 sm:w-6 sm:h-6 text-paper" strokeWidth={3} />
          )}
        </Link>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header line */}
          <div className="flex items-baseline gap-2 flex-wrap">
            <Link
              href={`/bingo/${item.actor.username}`}
              className="font-black text-base sm:text-lg lowercase text-ink hover:underline cursor-pointer"
            >
              @{item.actor.username || "user"}
            </Link>
            <span className="font-bold text-sm sm:text-base lowercase text-ink/70">
              {item.summary}
            </span>
            <span className="text-xs sm:text-sm font-bold text-ink/50">
              · {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
            </span>
          </div>

          {/* Goal badges - show single badge for progress updates, multiple for goal events */}
          {item.cellLabel && !isGoalEvent && (
            <div className="mt-2">
              <button
                onClick={() => setShowProgressUpdatesModal(true)}
                className="inline-block px-3 py-1 text-xs sm:text-sm font-black uppercase border-[2px] border-ink rounded-full hover:scale-105 transition-transform cursor-pointer"
                style={{ backgroundColor: "#F4B83F", color: "#121313" }}
              >
                {item.cellLabel}
              </button>
            </div>
          )}

          {/* Multiple goal badges for GOAL_ADDED/GOAL_EDITED events */}
          {isGoalEvent && cellLabels.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {cellLabels.map((label, index) => (
                <span
                  key={`${item.id}-${cellIds[index] || "cell"}-${label}`}
                  className="inline-block px-3 py-1 text-xs sm:text-sm font-black uppercase border-[2px] border-ink rounded-full"
                  style={{ backgroundColor: "#F4B83F", color: "#121313" }}
                >
                  {label}
                </span>
              ))}
            </div>
          )}

          {/* Caption for progress updates - click to open expanded view */}
          {item.caption && (
            <button
              onClick={() => handleOpenExpandedView()}
              className="mt-3 text-left w-full cursor-pointer hover:opacity-80 transition-opacity"
            >
              <p className="text-sm sm:text-base font-bold lowercase text-ink/90 whitespace-pre-line">
                {truncateCaption(item.caption).text}
              </p>
            </button>
          )}

          {/* Photo gallery for progress updates - click to open expanded view */}
          {item.photos && item.photos.length > 0 && (
            <button
              onClick={() => handleOpenExpandedView()}
              className="mt-3 flex gap-2 overflow-x-auto pb-1 cursor-pointer w-full text-left"
            >
              {item.photos.slice(0, 4).map((photo) => (
                <div
                  key={photo.id}
                  className="relative flex-shrink-0 w-20 h-20 sm:w-24 sm:h-24 bg-paper border-[2px] border-ink rounded-lg overflow-hidden shadow-folk-button hover:scale-105 transition-transform"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.thumbnailUrl || photo.url}
                    alt={photo.alt || `Progress photo`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
              {item.photos.length > 4 && (
                <div className="flex-shrink-0 w-20 h-20 sm:w-24 sm:h-24 bg-[#C0BFCD] border-[2px] border-ink rounded-lg flex items-center justify-center hover:scale-105 transition-transform">
                  <span className="text-xs sm:text-sm font-black text-ink">
                    +{item.photos.length - 4}
                  </span>
                </div>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4 pl-[52px] sm:pl-[64px]">
        <button
          onClick={handleToggleCongrats}
          disabled={toggleReactionMutation.isPending}
          className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold lowercase px-3 py-1.5 sm:py-2 rounded-full border-[2px] border-ink transition-colors min-h-[44px] min-w-[44px] ${
            item.viewerHasCongratulated
              ? "bg-[#E54B01] text-paper"
              : "bg-white text-ink hover:bg-paper"
          }`}
        >
          {toggleReactionMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" strokeWidth={3} aria-hidden />
          ) : (
            <>
              <Heart
                className="w-3 h-3 sm:w-4 sm:h-4"
                strokeWidth={3}
                fill={item.viewerHasCongratulated ? "currentColor" : "none"}
              />
              congrats
              {item.congratsCount > 0 && ` (${item.congratsCount})`}
            </>
          )}
        </button>

        <button
          onClick={() => setShowComposer(!showComposer)}
          className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold lowercase px-3 py-1.5 sm:py-2 rounded-full border-[2px] border-ink bg-white text-ink hover:bg-paper transition-colors"
        >
          <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={3} />
          comment
          {item.commentCount > 0 && ` (${item.commentCount})`}
        </button>
      </div>

      {/* Comments */}
      {item.comments.length > 0 && (
        <div className="pl-[52px] sm:pl-[64px] space-y-2 sm:space-y-3">
          {commentsToShow.map((comment) => {
            const parsedBody = parseMentionsForDisplay(comment.body);

            return (
              <div key={comment.id} className="text-sm sm:text-base">
                <Link
                  href={`/bingo/${comment.author.username}`}
                  className="font-black lowercase text-ink hover:text-[#E54B01] transition-colors"
                >
                  @{comment.author.username || "user"}
                </Link>{" "}
                <span className="font-bold text-ink/80">
                  {parsedBody.map((part, i) =>
                    part.isMention ? (
                      <Link
                        key={i}
                        href={`/bingo/${part.text.slice(1)}`}
                        className="text-[#E54B01] font-black lowercase hover:underline"
                      >
                        {part.text}
                      </Link>
                    ) : (
                      <span key={i}>{part.text}</span>
                    ),
                  )}
                </span>
                <span className="text-xs font-bold text-ink/50 ml-2">
                  {formatDistanceToNow(new Date(comment.createdAt), {
                    addSuffix: true,
                  })}
                </span>
              </div>
            );
          })}

          {hasMoreComments && (
            <button
              onClick={handleViewAllComments}
              disabled={fetchCommentsMutation.isPending}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold lowercase text-ink/60 hover:text-ink transition-colors disabled:opacity-50 min-h-[44px]"
            >
              {fetchCommentsMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={3} aria-hidden />
                  loading comments...
                </>
              ) : (
                `view all ${item.commentCount} comments`
              )}
            </button>
          )}
        </div>
      )}

      {/* Comment composer */}
      {showComposer && (
        <form onSubmit={handleSubmitComment} className="pl-[52px] sm:pl-[64px] mt-3 sm:mt-4">
          <textarea
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="add a comment..."
            rows={2}
            maxLength={500}
            className="w-full rounded-[12px] border-[2px] border-[#BC94AF] px-3 py-2 text-base font-bold lowercase text-ink placeholder:text-ink/40 focus:outline-none focus:border-[#F4B83F] resize-none"
            style={{ fontSize: "16px" }}
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs font-bold text-ink/50">
              enter to submit · shift+enter for new line
            </span>
            <button
              type="submit"
              disabled={!commentBody.trim() || addCommentMutation.isPending}
              className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-black uppercase px-4 py-2 min-h-[44px] min-w-[5rem] rounded-full border-[2px] border-ink bg-[#E54B01] text-paper hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {addCommentMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={3} aria-hidden />
              ) : (
                "post"
              )}
            </button>
          </div>
        </form>
      )}

      {/* Progress Updates Modal - shows when clicking on goal badge */}
      {showProgressUpdatesModal && item.cellLabel && item.cellId && (
        <ProgressUpdatesModal
          cellId={item.cellId}
          cellLabel={item.cellLabel}
          actorUsername={item.actor.username || "user"}
          isOpen={showProgressUpdatesModal}
          onClose={() => setShowProgressUpdatesModal(false)}
        />
      )}

      {/* Expanded Progress Update - shows when clicking on photos/caption */}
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
