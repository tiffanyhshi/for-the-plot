import { z } from "zod";

const RESERVED_USERNAMES = [
  "admin",
  "api",
  "app",
  "bingo",
  "feed",
  "your-bingo",
  "public-bingo-cards",
  "settings",
  "profile",
  "home",
  "login",
  "logout",
  "signup",
  "signin",
  "404",
  "500",
];

export const updateProfileSchema = z.object({
  username: z
    .string()
    .min(3, "username must be at least 3 characters")
    .max(20, "username is too long (max 20 characters)")
    .regex(
      /^[a-z][a-z0-9_]*$/,
      "username must start with a letter and contain only lowercase letters, numbers, and underscores",
    )
    .refine(
      (username) => !RESERVED_USERNAMES.includes(username.toLowerCase()),
      "this username is reserved",
    )
    .optional(),
  name: z.string().max(50, "name is too long (max 50 characters)").optional(),
  image: z.string().nullable().optional(),
  isProfilePublic: z.boolean().optional(),
});

export const sendFriendRequestSchema = z.object({
  username: z.string().min(1, "username is required").max(20, "username is too long"),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type SendFriendRequestInput = z.infer<typeof sendFriendRequestSchema>;
