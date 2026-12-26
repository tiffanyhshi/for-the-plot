import {
  useMutation,
  useQueryClient,
  useInfiniteQuery,
  type QueryClient,
} from "@tanstack/react-query";
import { authFetch } from "@/lib/auth-fetch";

export interface FeedItemAuthor {
  id: string;
  username: string | null;
  name: string | null;
  image: string | null;
}

export interface FeedComment {
  id: string;
  authorId: string;
  author: FeedItemAuthor;
  body: string;
  createdAt: string;
}

export interface FeedItem {
  id: string;
  actorId: string;
  actor: FeedItemAuthor;
  type: string;
  entityType: string;
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  commentCount: number;
  congratsCount: number;
  viewerHasCongratulated: boolean;
  comments: FeedComment[];
  isPublic?: boolean;
  // Progress Update fields
  caption?: string | null;
  photos?: Array<{
    id: string;
    url: string;
    thumbnailUrl: string | null;
    alt: string | null;
    displayOrder: number;
  }>;
  cellId?: string;
  cellLabel?: string;
  visibility?: "PRIVATE" | "FRIENDS" | "EVERYONE";
  progressUpdateType?: "PHOTOS_ADDED" | "COMPLETED";
  cellCompletedAt?: string | null;
  isFreeSpace?: boolean;
  targetType?: "PROGRESS_UPDATE" | "FEED_ITEM";
}

export async function fetchFeedPage(cursor?: string) {
  const url = new URL("/api/feed", window.location.origin);
  url.searchParams.set("limit", "25");
  if (cursor) {
    url.searchParams.set("cursor", cursor);
  }

  const response = await authFetch(url.toString());
  if (!response.ok) {
    throw new Error("Failed to fetch feed");
  }

  const data = await response.json();
  return data as { items: FeedItem[]; nextCursor: string | null };
}

/** Warm cache before navigating to /feed (e.g. tab hover). */
export function prefetchFeed(queryClient: QueryClient) {
  return queryClient.prefetchInfiniteQuery({
    queryKey: ["feed"],
    queryFn: ({ pageParam }) => fetchFeedPage(pageParam),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined as string | undefined,
  });
}

/**
 * Fetch feed items with infinite scroll
 */
export function useFeed() {
  return useInfiniteQuery({
    queryKey: ["feed"],
    queryFn: ({ pageParam }) => fetchFeedPage(pageParam),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined as string | undefined,
  });
}

/**
 * Add a comment to a feed item
 * Supports both Progress Updates and legacy FeedItems
 */
export function useAddComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      feedItemId,
      body,
      type,
    }: {
      feedItemId: string;
      body: string;
      type: string;
    }) => {
      // Use different endpoints based on item type
      const isProgressUpdate = type === "PROGRESS_UPDATE";
      const endpoint = isProgressUpdate
        ? `/api/v1/progress-updates/${feedItemId}/comments`
        : `/api/feed/${feedItemId}/comments`;

      const response = await authFetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to add comment");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      queryClient.invalidateQueries({ queryKey: ["userFeed"] });
    },
  });
}

/**
 * Toggle a congratulation reaction on a feed item
 * Supports both Progress Updates and legacy FeedItems
 */
export function useToggleReaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ feedItemId, type }: { feedItemId: string; type: string }) => {
      // Use different endpoints based on item type
      const isProgressUpdate = type === "PROGRESS_UPDATE";
      const endpoint = isProgressUpdate
        ? `/api/v1/progress-updates/${feedItemId}/reactions`
        : `/api/feed/${feedItemId}/reactions/toggle`;

      const response = await authFetch(endpoint, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to toggle reaction");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      queryClient.invalidateQueries({ queryKey: ["userFeed"] });
    },
  });
}

/**
 * Fetch all comments for a feed item
 * Supports both Progress Updates and legacy FeedItems
 */
export function useFeedItemComments(feedItemId: string, type: string) {
  return useMutation({
    mutationFn: async () => {
      // Use different endpoints based on item type
      const isProgressUpdate = type === "PROGRESS_UPDATE";
      const endpoint = isProgressUpdate
        ? `/api/v1/progress-updates/${feedItemId}/comments`
        : `/api/feed/${feedItemId}/comments/all`;

      const response = await authFetch(endpoint);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to fetch comments");
      }

      const data = await response.json();
      return data.comments as FeedComment[];
    },
  });
}

/**
 * Fetch a specific user's feed items with infinite scroll
 */
export function useUserFeed(username: string) {
  return useInfiniteQuery({
    queryKey: ["userFeed", username],
    queryFn: async ({ pageParam }) => {
      const url = new URL(`/api/v1/feed/user/${username}`, window.location.origin);
      url.searchParams.set("limit", "10");
      if (pageParam) {
        url.searchParams.set("cursor", pageParam);
      }

      const response = await authFetch(url.toString());
      if (!response.ok) {
        throw new Error("Failed to fetch user feed");
      }

      const data = await response.json();
      return data as { items: FeedItem[]; nextCursor: string | null; hasMore: boolean };
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined as string | undefined,
    enabled: !!username,
  });
}

/**
 * Toggle the public/private status of a feed item
 */
export function useToggleFeedItemPrivacy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (feedItemId: string) => {
      const response = await authFetch(`/api/v1/feed/${feedItemId}/toggle-privacy`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to toggle privacy");
      }

      return response.json() as Promise<{ isPublic: boolean }>;
    },
    onSuccess: () => {
      // Invalidate both main feed and user feed queries
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      queryClient.invalidateQueries({ queryKey: ["userFeed"] });
    },
  });
}
