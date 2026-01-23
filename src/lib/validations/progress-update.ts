import { z } from "zod";

// ============================================
// Enums
// ============================================

export const progressUpdateVisibilitySchema = z.enum(["PRIVATE", "FRIENDS", "EVERYONE"]);

// ============================================
// Photo Schema
// ============================================

export const progressUpdatePhotoSchema = z.object({
  url: z.string().url(),
  objectKey: z.string().optional(),
  thumbnailUrl: z.string().url().optional(),
  alt: z.string().max(200).optional(),
});

// ============================================
// Create Progress Update (VAL-2)
// ============================================

export const createProgressUpdateSchema = z.object({
  caption: z.string().max(500).optional(),
  visibility: progressUpdateVisibilitySchema.default("FRIENDS"),
  markAsComplete: z.boolean().default(false), // If true, type=COMPLETED and summary shows completion
  photos: z
    .array(progressUpdatePhotoSchema)
    .min(1, "At least one photo is required")
    .max(10, "Maximum 10 photos allowed"),
});

export type CreateProgressUpdateInput = z.infer<typeof createProgressUpdateSchema>;

// ============================================
// Add Comment (VAL-3)
// ============================================

export const addCommentSchema = z.object({
  body: z.string().min(1, "Comment cannot be empty").max(500, "Comment too long"),
});

export type AddCommentInput = z.infer<typeof addCommentSchema>;

// ============================================
// Toggle Reaction
// ============================================

export const toggleReactionSchema = z.object({
  type: z.enum(["CONGRATS"]).default("CONGRATS"),
});

export type ToggleReactionInput = z.infer<typeof toggleReactionSchema>;
