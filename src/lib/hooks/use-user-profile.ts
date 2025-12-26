import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface UserProfile {
  id: string;
  name: string | null;
  email: string;
  color: string | null;
}

interface UpdateProfileData {
  name?: string;
  color?: string;
}

// Fetch user profile
const fetchUserProfile = async (): Promise<UserProfile> => {
  const response = await fetch("/api/user/profile", {
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Failed to fetch profile");
  }
  const data = await response.json();
  return data.user;
};

// Update user profile
const updateUserProfile = async (data: UpdateProfileData): Promise<UserProfile> => {
  const response = await fetch("/api/user/profile", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || "Failed to update profile");
  }

  const result = await response.json();
  return result.user;
};

export function useUserProfile() {
  return useQuery({
    queryKey: ["user-profile"],
    queryFn: fetchUserProfile,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useUpdateUserProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateUserProfile,
    onSuccess: (updatedUser) => {
      // Update the user profile cache
      queryClient.setQueryData(["user-profile"], updatedUser);

      // Also update the session data if needed
      queryClient.invalidateQueries({ queryKey: ["session"] });

      toast.success("Profile updated successfully!");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update profile");
    },
  });
}
