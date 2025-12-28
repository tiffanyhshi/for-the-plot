import { z } from "zod";

// Validation schemas for Bingo API

export const updateCardSchema = z.object({
  title: z
    .string()
    .min(1, "title can't be empty")
    .max(100, "title is too long (max 100 characters)")
    .optional(),
  theme: z.record(z.string(), z.unknown()).optional(),
});

export const updateCellSchema = z.object({
  label: z.string().max(100, "goal text is too long (max 100 characters)").optional(),
  description: z.string().max(280, "details are too long (max 280 characters)").optional(),
  imageId: z.string().nullable().optional(),
  completedAt: z.string().datetime().nullable().optional(),
  completionNote: z
    .string()
    .max(280, "completion note is too long (max 280 characters)")
    .optional()
    .nullable(),
});

export const createImageSchema = z.object({
  url: z.string().url("invalid image url"),
  alt: z.string().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

export const createCellImageSchema = z.object({
  url: z.string().url("invalid image url"),
  objectKey: z.string().optional(),
  thumbnailUrl: z.string().url("invalid thumbnail url").optional(),
  alt: z.string().optional(),
  kind: z.enum(["PROGRESS", "MILESTONE"]).optional().default("PROGRESS"),
});

// Types inferred from schemas
export type UpdateCardInput = z.infer<typeof updateCardSchema>;
export type UpdateCellInput = z.infer<typeof updateCellSchema>;
export type CreateImageInput = z.infer<typeof createImageSchema>;
export type CreateCellImageInput = z.infer<typeof createCellImageSchema>;
