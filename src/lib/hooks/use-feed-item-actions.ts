"use client";

import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { authFetch } from "@/lib/auth-fetch";
import type { UpdateFeedEntryInput } from "@/lib/validations/feed";

export type FeedEntryTargetType = "PROGRESS_UPDATE" | "FEED_ITEM";

function resolveFeedEndpoint(id: string, targetType: FeedEntryTargetType): string {
  return targetType === "PROGRESS_UPDATE" ? `/api/v1/progress-updates/${id}` : `/api/v1/feed/${id}`;
}

function invalidateAllFeedRelatedQueries(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ["feed"] });
  queryClient.invalidateQueries({ queryKey: ["userFeed"] });
  queryClient.invalidateQueries({ queryKey: ["progress-updates"] });
  queryClient.invalidateQueries({ queryKey: ["bingo"] });
  queryClient.invalidateQueries({ queryKey: ["notifications"] });
  queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
}

export function useUpdateFeedEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      targetType,
      input,
    }: {
      id: string;
      targetType: FeedEntryTargetType;
      input: UpdateFeedEntryInput;
    }) => {
      const response = await authFetch(resolveFeedEndpoint(id, targetType), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ error: "failed to update feed item" }));
        throw new Error(errorData.error || "failed to update feed item");
      }

      return response.json();
    },
    onSuccess: () => {
      invalidateAllFeedRelatedQueries(queryClient);
    },
  });
}

export function useDeleteFeedEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, targetType }: { id: string; targetType: FeedEntryTargetType }) => {
      const response = await authFetch(resolveFeedEndpoint(id, targetType), {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ error: "failed to delete feed item" }));
        throw new Error(errorData.error || "failed to delete feed item");
      }

      return response.json();
    },
    onSuccess: () => {
      invalidateAllFeedRelatedQueries(queryClient);
    },
  });
}
