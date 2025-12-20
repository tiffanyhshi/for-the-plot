import { z } from "zod";

// Validation schemas for Bingo API

export const updateCardSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  theme: z.record(z.string(), z.unknown()).optional(),
});

// Helper to check if label is one word (allows hyphens)
const isOneWord = (str: string) => {
  const trimmed = str.trim();
  if (!trimmed) return true; // Empty is ok
  // Allow hyphens but no spaces
  return !trimmed.includes(' ');
};

export const updateCellSchema = z.object({
  label: z.string().max(24).optional().refine(
    (val) => !val || isOneWord(val),
    { message: "Keep it to one word (hyphens ok, spaces not)" }
  ),
  description: z.string().max(280).optional(),
  imageId: z.string().nullable().optional(),
  completedAt: z.string().datetime().nullable().optional(), // ISO string or null
  completionNote: z.string().max(280).optional().nullable(),
});

export const createImageSchema = z.object({
  url: z.string().url(),
  alt: z.string().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

export const createCellImageSchema = z.object({
  url: z.string().url(),
  alt: z.string().optional(),
  kind: z.enum(["PROGRESS", "MILESTONE"]).optional().default("PROGRESS"),
});

// Types inferred from schemas
export type UpdateCardInput = z.infer<typeof updateCardSchema>;
export type UpdateCellInput = z.infer<typeof updateCellSchema>;
export type CreateImageInput = z.infer<typeof createImageSchema>;
export type CreateCellImageInput = z.infer<typeof createCellImageSchema>;

