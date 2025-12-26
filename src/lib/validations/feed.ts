import { z } from "zod";

export const createCommentSchema = z.object({
  body: z
    .string()
    .min(1, "comment can't be empty")
    .max(500, "comment is too long (max 500 characters)"),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
