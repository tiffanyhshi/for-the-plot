import { z } from "zod";

export const createCommentSchema = z.object({
  body: z
    .string()
    .min(1, "comment can't be empty")
    .max(500, "comment is too long (max 500 characters)"),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;

export const feedEntryVisibilitySchema = z.enum(["PRIVATE", "FRIENDS", "EVERYONE"]);
export type FeedEntryVisibility = z.infer<typeof feedEntryVisibilitySchema>;

export const updateFeedEntrySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("mark_done"),
    cellId: z.string().min(1).optional(),
    completionNote: z.string().max(280, "completion note is too long").nullable().optional(),
  }),
  z
    .object({
      action: z.literal("visibility_change"),
      visibility: feedEntryVisibilitySchema.optional(),
      isPublic: z.boolean().optional(),
    })
    .refine((data) => data.visibility !== undefined || data.isPublic !== undefined, {
      message: "either visibility or isPublic must be provided",
    }),
  z
    .object({
      action: z.literal("edit"),
      caption: z
        .string()
        .max(500, "caption is too long (max 500 characters)")
        .nullable()
        .optional(),
      summary: z
        .string()
        .trim()
        .min(1, "summary can't be empty")
        .max(200, "summary is too long (max 200 characters)")
        .optional(),
    })
    .refine((data) => data.caption !== undefined || data.summary !== undefined, {
      message: "nothing to edit",
    }),
]);

export type UpdateFeedEntryInput = z.infer<typeof updateFeedEntrySchema>;
