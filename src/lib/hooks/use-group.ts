"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

// Types
interface Group {
  id: string;
  name: string;
  code: string;
  members: Array<{
    id: string;
    name: string | null;
    email: string;
    image: string | null;
    color: string | null;
  }>;
}

interface CurrentGroupResponse {
  group: Group | null;
}

interface GroupStreak {
  id: string;
  name: string;
  code: string;
  currentStreak: number;
  longestStreak: number;
  lastStreakDate: string | null;
  memberCount: number;
}

interface StreakDay {
  date: string;
  totalMembers: number;
  submittedMembers: number;
  achievedStreak: boolean;
  percentage: number;
}

interface GroupStreakResponse {
  group: GroupStreak | null;
  streakDays: StreakDay[];
}

// API Functions
const groupApi = {
  getCurrentGroup: async (): Promise<CurrentGroupResponse> => {
    const response = await fetch("/api/group/current");
    if (!response.ok) {
      throw new Error("Failed to fetch current group");
    }
    return response.json();
  },

  createGroup: async (name: string) => {
    const response = await fetch("/api/group/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to create group");
    }
    return response.json();
  },

  joinGroup: async (code: string) => {
    const response = await fetch("/api/group/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to join group");
    }
    return response.json();
  },

  getGroupStreak: async (): Promise<GroupStreakResponse> => {
    const response = await fetch("/api/group/streak");
    if (!response.ok) {
      throw new Error("Failed to fetch group streak");
    }
    return response.json();
  },
};

// Custom Hooks
export function useCurrentGroup() {
  return useQuery({
    queryKey: ["group", "current"],
    queryFn: groupApi.getCurrentGroup,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useCreateGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: groupApi.createGroup,
    onSuccess: () => {
      // Invalidate and refetch group queries
      queryClient.invalidateQueries({ queryKey: ["group"] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useJoinGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: groupApi.joinGroup,
    onSuccess: (data) => {
      toast.success(`Joined "${data.group.name}"! 🎉`);
      // Invalidate and refetch group queries
      queryClient.invalidateQueries({ queryKey: ["group"] });
    },
    onError: (error: Error) => {
      // Provide better error messages based on the error
      if (error.message === "Group not found") {
        toast.error(
          "That group code doesn't exist. Please check the code and try again.",
        );
      } else if (error.message === "Group code is required") {
        toast.error("Please enter a group code.");
      } else if (error.message === "Unauthorized") {
        toast.error("Please sign in to join a group.");
      } else {
        toast.error("Failed to join group. Please try again.");
      }
    },
  });
}

export function useGroupStreak() {
  return useQuery({
    queryKey: ["group", "streak"],
    queryFn: groupApi.getGroupStreak,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}
