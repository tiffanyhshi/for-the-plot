import { useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";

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
}

/**
 * Fetch feed items with infinite scroll
 */
export function useFeed() {
  return useInfiniteQuery({
    queryKey: ["feed"],
    queryFn: async ({ pageParam }) => {
      const url = new URL("/api/feed", window.location.origin);
      url.searchParams.set("limit", "25");
      if (pageParam) {
        url.searchParams.set("cursor", pageParam);
      }

      const response = await fetch(url.toString(), {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch feed");
      }

      const data = await response.json();
      return data as { items: FeedItem[]; nextCursor: string | null };
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined as string | undefined,
  });
}

/**
 * Add a comment to a feed item
 */
export function useAddComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ feedItemId, body }: { feedItemId: string; body: string }) => {
      const response = await fetch(`/api/feed/${feedItemId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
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
    },
  });
}

/**
 * Toggle a congratulation reaction on a feed item
 */
export function useToggleReaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (feedItemId: string) => {
      const response = await fetch(`/api/feed/${feedItemId}/reactions/toggle`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to toggle reaction");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
  });
}

/**
 * Fetch all comments for a feed item
 */
export function useFeedItemComments(feedItemId: string) {
  return useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/feed/${feedItemId}/comments/all`, {
        credentials: "include",
      });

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

      const response = await fetch(url.toString(), {
        credentials: "include",
      });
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
      const response = await fetch(`/api/v1/feed/${feedItemId}/toggle-privacy`, {
        method: "POST",
        credentials: "include",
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
