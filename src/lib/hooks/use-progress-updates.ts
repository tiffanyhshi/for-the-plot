"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authFetch } from "@/lib/auth-fetch";

// ============================================
// Types
// ============================================

export interface ProgressUpdatePhoto {
  id: string;
  url: string;
  thumbnailUrl: string | null;
  alt: string | null;
  displayOrder: number;
}

export interface ProgressUpdateComment {
  id: string;
  progressUpdateId: string;
  authorId: string;
  body: string;
  createdAt: string;
  author: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
  };
}

export interface ProgressUpdate {
  id: string;
  cellId: string;
  actorId: string;
  caption: string | null;
  type: "PHOTOS_ADDED" | "COMPLETED";
  visibility: "PRIVATE" | "FRIENDS" | "EVERYONE";
  summary: string;
  cellLabel: string;
  cardId: string;
  createdAt: string;
  actor: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
  };
  photos: ProgressUpdatePhoto[];
  comments: ProgressUpdateComment[];
  viewerHasCongratulated: boolean;
  commentCount: number;
  congratsCount: number;
}

export interface CreateProgressUpdateInput {
  caption?: string;
  visibility?: "PRIVATE" | "FRIENDS" | "EVERYONE";
  markAsComplete?: boolean; // If true, type=COMPLETED and summary shows completion
  photos: Array<{
    url: string;
    objectKey?: string;
    thumbnailUrl?: string;
    alt?: string;
  }>;
}

// ============================================
// API Functions
// ============================================

async function fetchProgressUpdates(
  cellId: string,
  cursor?: string,
  limit = 10,
): Promise<{
  progressUpdates: ProgressUpdate[];
  nextCursor: string | null;
  hasMore: boolean;
}> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  params.set("limit", String(limit));

  const response = await authFetch(`/api/v1/bingo/cells/${cellId}/progress-updates?${params}`);

  if (!response.ok) {
    throw new Error("Failed to fetch progress updates");
  }

  return response.json();
}

async function createProgressUpdate(
  cellId: string,
  data: CreateProgressUpdateInput,
): Promise<{ progressUpdate: ProgressUpdate }> {
  const response = await authFetch(`/api/v1/bingo/cells/${cellId}/progress-updates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to create progress update" }));
    throw new Error(error.error || "Failed to create progress update");
  }

  return response.json();
}

async function deleteProgressUpdate(progressUpdateId: string): Promise<void> {
  const response = await authFetch(`/api/v1/progress-updates/${progressUpdateId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Failed to delete progress update" }));
    throw new Error(error.error || "Failed to delete progress update");
  }
}

async function addComment(
  progressUpdateId: string,
  body: string,
): Promise<{ comment: ProgressUpdateComment }> {
  const response = await authFetch(`/api/v1/progress-updates/${progressUpdateId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Failed to add comment" }));
    throw new Error(error.error || "Failed to add comment");
  }

  return response.json();
}

async function fetchComments(
  progressUpdateId: string,
): Promise<{ comments: ProgressUpdateComment[] }> {
  const response = await authFetch(`/api/v1/progress-updates/${progressUpdateId}/comments`);

  if (!response.ok) {
    throw new Error("Failed to fetch comments");
  }

  return response.json();
}

async function toggleReaction(
  progressUpdateId: string,
): Promise<{ added: boolean; reactionCount: number }> {
  const response = await authFetch(`/api/v1/progress-updates/${progressUpdateId}/reactions`, {
    method: "POST",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Failed to toggle reaction" }));
    throw new Error(error.error || "Failed to toggle reaction");
  }

  return response.json();
}

// ============================================
// Hooks (HOOK-2 through HOOK-6)
// ============================================

/**
 * HOOK-2: Query hook to get progress updates for a cell
 */
export function useProgressUpdates(cellId: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["progress-updates", cellId],
    queryFn: () => fetchProgressUpdates(cellId),
    enabled: options?.enabled !== false && !!cellId,
  });
}

/**
 * HOOK-3: Mutation hook to create a progress update
 */
export function useCreateProgressUpdate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cellId, data }: { cellId: string; data: CreateProgressUpdateInput }) =>
      createProgressUpdate(cellId, data),
    onSuccess: (_, variables) => {
      // Invalidate progress updates for this cell
      queryClient.invalidateQueries({ queryKey: ["progress-updates", variables.cellId] });
      // Also invalidate the bingo card (for updated cell data)
      queryClient.invalidateQueries({ queryKey: ["bingo", "active-card"] });
      // And the feed
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
  });
}

/**
 * HOOK-4: Mutation hook to delete a progress update
 */
export function useDeleteProgressUpdate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (progressUpdateId: string) => deleteProgressUpdate(progressUpdateId),
    onSuccess: () => {
      // Invalidate all progress updates queries
      queryClient.invalidateQueries({ queryKey: ["progress-updates"] });
      // Also invalidate the bingo card
      queryClient.invalidateQueries({ queryKey: ["bingo", "active-card"] });
      // And the feed + user profile feed + notifications
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      queryClient.invalidateQueries({ queryKey: ["userFeed"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
    },
  });
}

/**
 * HOOK-5: Mutation hook to add a comment to a progress update
 */
export function useAddProgressUpdateComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ progressUpdateId, body }: { progressUpdateId: string; body: string }) =>
      addComment(progressUpdateId, body),
    onSuccess: () => {
      // Invalidate all progress updates queries (to update comment counts)
      queryClient.invalidateQueries({ queryKey: ["progress-updates"] });
    },
  });
}

/**
 * Fetch all comments for a progress update
 */
export function useProgressUpdateComments(progressUpdateId: string) {
  return useMutation({
    mutationFn: () => fetchComments(progressUpdateId),
  });
}

/**
 * HOOK-6: Mutation hook to toggle reaction on a progress update
 */
export function useToggleProgressUpdateReaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (progressUpdateId: string) => toggleReaction(progressUpdateId),
    onSuccess: () => {
      // Invalidate all progress updates queries (to update reaction counts)
      queryClient.invalidateQueries({ queryKey: ["progress-updates"] });
    },
  });
}
