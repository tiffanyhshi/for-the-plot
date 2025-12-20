import { z } from "zod";

// Validation schemas for Bingo API

export const updateCardSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  theme: z.record(z.string(), z.unknown()).optional(),
});

export const updateCellSchema = z.object({
  label: z.string().max(24).optional(),
  description: z.string().max(280).optional(),
  imageId: z.string().nullable().optional(),
});

export const createImageSchema = z.object({
  url: z.string().url(),
  alt: z.string().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

// Types inferred from schemas
export type UpdateCardInput = z.infer<typeof updateCardSchema>;
export type UpdateCellInput = z.infer<typeof updateCellSchema>;
export type CreateImageInput = z.infer<typeof createImageSchema>;

