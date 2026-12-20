"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Loader2 } from "lucide-react";
import { parseMentionsForDisplay } from "@/lib/mentions";
import type { FeedComment } from "@/lib/hooks/use-feed";

interface FeedItemCommentsProps {
  comments: FeedComment[];
  totalCommentCount: number;
  showAllComments: boolean;
  isLoadingAll: boolean;
  onViewAllComments: () => void;
  showComposer: boolean;
  commentBody: string;
  isSubmitting: boolean;
  onCommentBodyChange: (value: string) => void;
  onSubmitComment: (e: React.FormEvent) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
}

export function FeedItemComments({
  comments,
  totalCommentCount,
  showAllComments,
  isLoadingAll,
  onViewAllComments,
  showComposer,
  commentBody,
  isSubmitting,
  onCommentBodyChange,
  onSubmitComment,
  onKeyDown,
}: FeedItemCommentsProps) {
  const hasMoreComments = totalCommentCount > 2 && !showAllComments;

  return (
    <>
      {comments.length > 0 && (
        <div className="pl-[52px] sm:pl-[64px] space-y-2 sm:space-y-3">
          {comments.map((comment) => {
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
              type="button"
              onClick={onViewAllComments}
              disabled={isLoadingAll}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold lowercase text-ink/60 hover:text-ink transition-colors disabled:opacity-50 min-h-[44px]"
            >
              {isLoadingAll ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={3} aria-hidden />
                  loading comments...
                </>
              ) : (
                `view all ${totalCommentCount} comments`
              )}
            </button>
          )}
        </div>
      )}

      {showComposer && (
        <form onSubmit={onSubmitComment} className="pl-[52px] sm:pl-[64px] mt-3 sm:mt-4">
          <textarea
            value={commentBody}
            onChange={(e) => onCommentBodyChange(e.target.value)}
            onKeyDown={onKeyDown}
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
              className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-black uppercase px-4 py-2 min-h-[44px] min-w-[5rem] rounded-full border-[2px] border-ink bg-[#E54B01] text-paper hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={3} aria-hidden />
              ) : (
                "post"
              )}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
