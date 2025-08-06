"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

// Types
interface TodaysSubmission {
  hasSubmitted: boolean;
  submission: {
    id: string;
    x: number;
    y: number;
    date: string;
    submittedAt: string;
  } | null;
}

interface DailyAxes {
  xNegativeLabel: string;
  xPositiveLabel: string;
  yNegativeLabel: string;
  yPositiveLabel: string;
}

interface GroupSubmission {
  id: string;
  x: number;
  y: number;
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
    color: string | null;
  };
  submittedAt: string;
}

// API Functions
const alignmentApi = {
  getTodaysSubmission: async (): Promise<TodaysSubmission> => {
    const response = await fetch("/api/alignment/today");
    if (!response.ok) {
      throw new Error("Failed to fetch today's submission");
    }
    return response.json();
  },

  getDailyAxes: async (): Promise<DailyAxes> => {
    const response = await fetch("/api/alignment/axes");
    if (!response.ok) {
      throw new Error("Failed to fetch daily axes");
    }
    return response.json();
  },

  submitAlignment: async (x: number, y: number) => {
    const response = await fetch("/api/alignment/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ x, y }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to submit alignment");
    }
    return response.json();
  },

  getGroupSubmissions: async (
    groupId: string,
  ): Promise<{
    submissions: GroupSubmission[];
  }> => {
    const response = await fetch(`/api/group/submissions?groupId=${groupId}`);
    if (!response.ok) {
      throw new Error("Failed to fetch group submissions");
    }
    return response.json();
  },
};

// Custom Hooks
export function useTodaysSubmission() {
  return useQuery({
    queryKey: ["alignment", "today"],
    queryFn: alignmentApi.getTodaysSubmission,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useSubmitAlignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ x, y }: { x: number; y: number }) => {
      console.log("🚀 useSubmitAlignment: Mutation triggered with:", { x, y });
      console.log(
        "🚀 useSubmitAlignment: About to call alignmentApi.submitAlignment",
      );
      return alignmentApi.submitAlignment(x, y);
    },
    onSuccess: (data) => {
      console.log("✅ useSubmitAlignment: Mutation success:", data);
      toast.success("Alignment submitted! 🎯");
      // Invalidate and refetch related queries
      queryClient.invalidateQueries({ queryKey: ["alignment"] });
      queryClient.invalidateQueries({ queryKey: ["group"] });
    },
    onError: (error: Error) => {
      console.error("❌ useSubmitAlignment: Mutation error:", error);
      toast.error(error.message);
    },
  });
}

export function useGroupSubmissions(groupId: string | undefined) {
  return useQuery({
    queryKey: ["group", "submissions", groupId],
    queryFn: () => alignmentApi.getGroupSubmissions(groupId!),
    enabled: !!groupId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}

export function useDailyAxes() {
  return useQuery({
    queryKey: ["alignment", "daily-axes"],
    queryFn: alignmentApi.getDailyAxes,
    staleTime: 1000 * 60 * 60, // 1 hour - axes don't change often
  });
}
