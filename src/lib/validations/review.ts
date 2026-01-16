import { z } from "zod";

// Log a review
export const logReviewSchema = z.object({
  cardId: z.string().uuid(),
  result: z.enum(["knew_it", "didnt_know"]),
  timeSpentMs: z.number().int().positive().optional(),
});

export type LogReviewInput = z.infer<typeof logReviewSchema>;

// Review result enum
export const reviewResultSchema = z.enum(["knew_it", "didnt_know"]);
export type ReviewResult = z.infer<typeof reviewResultSchema>;

