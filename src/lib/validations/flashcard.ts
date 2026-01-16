import { z } from "zod";

// Request to enrich a word
export const enrichRequestSchema = z.object({
  word: z.string().min(1, "Word is required").max(100, "Word is too long"),
  isPublic: z.boolean().default(true),
});

export type EnrichRequest = z.infer<typeof enrichRequestSchema>;

// OpenAI response validation
export const openAIResponseSchema = z.object({
  article: z.string().nullable(),
  frenchWord: z.string(),
  englishMeaning: z.string(),
  ipa: z.string(),
  contextSentenceFr: z.string(),
  contextSentenceEn: z.string(),
});

export type OpenAIResponse = z.infer<typeof openAIResponseSchema>;

// Flashcard insert schema
export const flashcardInsertSchema = z.object({
  createdByUserId: z.string().uuid().nullable().optional(),
  isPublic: z.boolean().default(true),
  frenchWord: z.string().min(1),
  article: z.string().nullable().optional(),
  englishMeaning: z.string().min(1),
  ipa: z.string().min(1),
  contextSentenceFr: z.string().min(1),
  contextSentenceEn: z.string().min(1),
  audioNormalUrl: z.string().url(),
  audioSlowUrl: z.string().url(),
});

export type FlashcardInsert = z.infer<typeof flashcardInsertSchema>;

// Update flashcard status
export const flashcardUpdateSchema = z.object({
  status: z.enum(["new", "learning", "learned"]).optional(),
});

export type FlashcardUpdate = z.infer<typeof flashcardUpdateSchema>;

// Card status enum
export const cardStatusSchema = z.enum(["new", "learning", "learned"]);
export type CardStatus = z.infer<typeof cardStatusSchema>;

