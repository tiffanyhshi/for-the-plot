"use client";

import { useState } from "react";
import {
  FeedItem,
  FeedComment,
  useAddComment,
  useToggleReaction,
  useFeedItemComments,
  useToggleFeedItemPrivacy,
} from "@/lib/hooks/use-feed";
import { useAuth } from "@/lib/hooks/use-auth";
import { MessageCircle, Heart, User, Globe, Lock } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { parseMentionsForDisplay } from "@/lib/mentions";

interface FeedItemCardProps {
  item: FeedItem;
}

export function FeedItemCard({ item }: FeedItemCardProps) {
  const { user } = useAuth();
  const [showAllComments, setShowAllComments] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const [commentBody, setCommentBody] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [allComments, setAllComments] = useState<FeedComment[]>([]);
  const [isPublic, setIsPublic] = useState(item.isPublic !== false); // Default to public

  const addCommentMutation = useAddComment();
  const toggleReactionMutation = useToggleReaction();
  const fetchCommentsMutation = useFeedItemComments(item.id);
  const togglePrivacyMutation = useToggleFeedItemPrivacy();

  const isOwnItem = user?.id === item.actorId;

  const handleToggleCongrats = async () => {
    try {
      await toggleReactionMutation.mutateAsync(item.id);
    } catch (error) {
      console.error("Error toggling reaction:", error);
      toast.error("Failed to react");
    }
  };

  const handleTogglePrivacy = async () => {
    try {
      const result = await togglePrivacyMutation.mutateAsync(item.id);
      setIsPublic(result.isPublic);
      toast.success(result.isPublic ? "Now public" : "Now private");
    } catch (error) {
      console.error("Error toggling privacy:", error);
      toast.error("Failed to update privacy");
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await addCommentMutation.mutateAsync({
        feedItemId: item.id,
        body: commentBody.trim(),
      });
      setCommentBody("");
      setShowComposer(false);
      toast.success("Comment added!");
    } catch (error) {
      console.error("Error adding comment:", error);
      toast.error("Failed to add comment");
    } finally {
      setIsSubmitting(false);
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
    } catch (error) {
      console.error("Error fetching comments:", error);
      toast.error("Failed to load comments");
    }
  };

  const commentsToShow = showAllComments ? allComments : item.comments;
  const hasMoreComments = item.commentCount > 2 && !showAllComments;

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

          {/* Goal badges */}
          {item.metadata && typeof item.metadata === "object" && (
            <>
              {/* Single goal badge */}
              {"cellLabel" in item.metadata && (
                <div className="mt-2">
                  <span
                    className="inline-block px-3 py-1 text-xs sm:text-sm font-black uppercase border-[2px] border-ink rounded-full"
                    style={{ backgroundColor: "#F4B83F", color: "#121313" }}
                  >
                    {String(item.metadata.cellLabel)}
                  </span>
                </div>
              )}

              {/* Multiple goal badges */}
              {"cellLabels" in item.metadata && Array.isArray(item.metadata.cellLabels) && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {item.metadata.cellLabels.map((label, index) => (
                    <span
                      key={index}
                      className="inline-block px-3 py-1 text-xs sm:text-sm font-black uppercase border-[2px] border-ink rounded-full"
                      style={{ backgroundColor: "#F4B83F", color: "#121313" }}
                    >
                      {String(label)}
                    </span>
                  ))}
                </div>
              )}

              {/* Photo gallery for PHOTOS_ADDED items */}
              {"imageUrls" in item.metadata &&
                Array.isArray(item.metadata.imageUrls) &&
                item.metadata.imageUrls.length > 0 && (
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {item.metadata.imageUrls.slice(0, 4).map((url, index) => (
                      <div
                        key={index}
                        className="relative flex-shrink-0 w-20 h-20 sm:w-24 sm:h-24 bg-paper border-[2px] border-ink rounded-lg overflow-hidden shadow-folk-button"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={String(url)}
                          alt={`Progress photo ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                    {item.metadata.imageUrls.length > 4 && (
                      <div className="flex-shrink-0 w-20 h-20 sm:w-24 sm:h-24 bg-[#C0BFCD] border-[2px] border-ink rounded-lg flex items-center justify-center">
                        <span className="text-xs sm:text-sm font-black text-ink">
                          +{item.metadata.imageUrls.length - 4}
                        </span>
                      </div>
                    )}
                  </div>
                )}
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4 pl-[52px] sm:pl-[64px]">
        <button
          onClick={handleToggleCongrats}
          disabled={toggleReactionMutation.isPending}
          className={`flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-bold lowercase px-3 py-1.5 sm:py-2 rounded-full border-[2px] border-ink transition-colors ${
            item.viewerHasCongratulated
              ? "bg-[#E54B01] text-paper"
              : "bg-white text-ink hover:bg-paper"
          }`}
        >
          <Heart
            className="w-3 h-3 sm:w-4 sm:h-4"
            strokeWidth={3}
            fill={item.viewerHasCongratulated ? "currentColor" : "none"}
          />
          congrats
          {item.congratsCount > 0 && ` (${item.congratsCount})`}
        </button>

        {/* Privacy Toggle (only for own items) */}
        {isOwnItem && (
          <button
            onClick={handleTogglePrivacy}
            disabled={togglePrivacyMutation.isPending}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-bold lowercase px-3 py-1.5 sm:py-2 rounded-full border-[2px] border-ink bg-white text-ink hover:bg-paper transition-colors ml-auto"
            title={isPublic ? "Make private" : "Make public"}
          >
            {isPublic ? (
              <>
                <Globe className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={3} />
                <span className="hidden sm:inline">public</span>
              </>
            ) : (
              <>
                <Lock className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={3} />
                <span className="hidden sm:inline">private</span>
              </>
            )}
          </button>
        )}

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
              className="text-xs sm:text-sm font-bold lowercase text-ink/60 hover:text-ink transition-colors disabled:opacity-50"
            >
              {fetchCommentsMutation.isPending
                ? "loading..."
                : `view all ${item.commentCount} comments`}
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
              disabled={!commentBody.trim() || isSubmitting}
              className="text-xs sm:text-sm font-black uppercase px-4 py-2 rounded-full border-[2px] border-ink bg-[#E54B01] text-paper hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "posting..." : "post"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
