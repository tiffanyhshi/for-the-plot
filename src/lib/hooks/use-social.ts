import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authFetch } from "@/lib/auth-fetch";

export interface Friend {
  id: string;
  username: string | null;
  name: string | null;
  image: string | null;
  card?: {
    id: string;
    filledCells: number;
    completedCells: number;
  } | null;
}

export interface FriendSuggestion {
  id: string;
  username: string | null;
  name: string | null;
  image: string | null;
  mutualFriendsCount: number;
}

interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: string;
  createdAt: string;
  fromUser: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
  };
}

interface FriendRequestsResponse {
  requests: FriendRequest[];
  pendingCount: number;
}

/**
 * Fetch all friends for the current user
 */
export function useFriends() {
  return useQuery({
    queryKey: ["social", "friends"],
    queryFn: async () => {
      const response = await authFetch("/api/social/friends");
      if (!response.ok) {
        throw new Error("Failed to fetch friends");
      }
      const data = await response.json();
      return data.friends as Friend[];
    },
  });
}

/**
 * Fetch all pending friend requests
 */
export function useFriendRequests() {
  return useQuery({
    queryKey: ["social", "friend-requests"],
    queryFn: async () => {
      const response = await authFetch("/api/social/requests");
      if (!response.ok) {
        throw new Error("Failed to fetch friend requests");
      }
      return (await response.json()) as FriendRequestsResponse;
    },
  });
}

/**
 * Send a friend request to another user
 */
export function useSendFriendRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (username: string) => {
      const response = await authFetch("/api/social/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to send friend request");
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate friend requests to update any pending lists
      queryClient.invalidateQueries({ queryKey: ["social", "friend-requests"] });
    },
  });
}

/**
 * Approve a friend request
 */
export function useApproveFriendRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (requestId: string) => {
      const response = await authFetch(`/api/social/requests/${requestId}/approve`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to approve friend request");
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate both friend requests and friends list
      queryClient.invalidateQueries({ queryKey: ["social", "friend-requests"] });
      queryClient.invalidateQueries({ queryKey: ["social", "friends"] });
    },
  });
}

/**
 * Deny a friend request
 */
export function useDenyFriendRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (requestId: string) => {
      const response = await authFetch(`/api/social/requests/${requestId}/deny`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to deny friend request");
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate friend requests to update the list
      queryClient.invalidateQueries({ queryKey: ["social", "friend-requests"] });
    },
  });
}

/**
 * Get friend suggestions based on mutual friends
 */
export function useFriendSuggestions() {
  return useQuery({
    queryKey: ["social", "friend-suggestions"],
    queryFn: async () => {
      const response = await authFetch("/api/social/suggestions");

      if (!response.ok) {
        throw new Error("Failed to fetch friend suggestions");
      }

      const data = await response.json();
      return data.suggestions as FriendSuggestion[];
    },
  });
}

export interface UserFriendsData {
  friendsCount: number;
  friends: Array<{
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
    isMutual: boolean;
  }>;
  mutualFriendsCount: number;
}

/**
 * Fetch a user's friends list (for public profile view)
 */
export function useUserFriends(username: string | undefined) {
  return useQuery({
    queryKey: ["social", "user-friends", username],
    queryFn: async () => {
      if (!username) throw new Error("Username required");

      const response = await authFetch(`/api/social/user-friends/${username}`);
      if (!response.ok) {
        throw new Error("Failed to fetch user friends");
      }
      return (await response.json()) as UserFriendsData;
    },
    enabled: !!username,
  });
}
