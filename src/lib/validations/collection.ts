import { z } from "zod";

// Create collection
export const createCollectionSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name is too long"),
  description: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid color format").default("#6366f1"),
  icon: z.string().max(10).optional(),
});

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;

// Update collection
export const updateCollectionSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  icon: z.string().max(10).optional(),
});

export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;

// Add cards to collection
export const addCardsToCollectionSchema = z.object({
  cardIds: z.array(z.string().uuid()).min(1, "At least one card is required"),
});

export type AddCardsToCollectionInput = z.infer<typeof addCardsToCollectionSchema>;

// Remove cards from collection
export const removeCardsFromCollectionSchema = z.object({
  cardIds: z.array(z.string().uuid()).min(1, "At least one card is required"),
});

export type RemoveCardsFromCollectionInput = z.infer<typeof removeCardsFromCollectionSchema>;

// Clone collection
export const cloneCollectionSchema = z.object({
  sourceCollectionId: z.string().uuid(),
  newName: z.string().min(1).max(100).optional(),
});

export type CloneCollectionInput = z.infer<typeof cloneCollectionSchema>;

// Admin generate collection
export const generateCollectionSchema = z.object({
  theme: z.string().min(1, "Theme is required").max(200),
  cardCount: z.number().int().min(5).max(50).default(15),
  description: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#6366f1"),
  icon: z.string().max(10).optional(),
});

export type GenerateCollectionInput = z.infer<typeof generateCollectionSchema>;

