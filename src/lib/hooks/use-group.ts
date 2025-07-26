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
    onSuccess: (data) => {
      toast.success(`Group "${data.group.name}" created! 🎉`);
      toast.success(`Share code: ${data.group.code} 📋`);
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
      toast.error(error.message);
    },
  });
}
