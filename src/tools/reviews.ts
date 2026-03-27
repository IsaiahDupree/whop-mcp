/**
 * Whop Reviews Tools
 * Product review management
 */

import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopReview } from "../types.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

export const ListReviewsSchema = z.object({
  product_id: z.string().optional().describe("Filter by product ID"),
  user_id: z.string().optional().describe("Filter by user ID"),
  rating: z.number().min(1).max(5).optional().describe("Filter by star rating (1-5)"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetReviewSchema = z.object({
  review_id: z.string().describe("Review ID"),
});

export const CreateReviewSchema = z.object({
  product_id: z.string().describe("Product ID being reviewed"),
  rating: z.number().min(1).max(5).describe("Star rating (1-5)"),
  content: z.string().optional().describe("Review text content"),
});

export const UpdateReviewSchema = z.object({
  review_id: z.string().describe("Review ID"),
  rating: z.number().min(1).max(5).optional().describe("Star rating (1-5)"),
  content: z.string().optional().describe("Review text content"),
});

export const DeleteReviewSchema = z.object({
  review_id: z.string().describe("Review ID"),
});

// ─── Handlers ────────────────────────────────────────────────────────────────

export async function listReviews(
  client: WhopClient,
  input: z.infer<typeof ListReviewsSchema>
) {
  return client.get<{ data: WhopReview[] }>("/reviews", {
    product_id: input.product_id,
    user_id: input.user_id,
    rating: input.rating,
    page: input.page,
    per: input.per,
  });
}

export async function getReview(
  client: WhopClient,
  input: z.infer<typeof GetReviewSchema>
) {
  return client.get<WhopReview>(`/reviews/${input.review_id}`);
}

export async function createReview(
  client: WhopClient,
  input: z.infer<typeof CreateReviewSchema>
) {
  return client.post<WhopReview>("/reviews", input);
}

export async function updateReview(
  client: WhopClient,
  input: z.infer<typeof UpdateReviewSchema>
) {
  const { review_id, ...body } = input;
  return client.patch<WhopReview>(`/reviews/${review_id}`, body);
}

export async function deleteReview(
  client: WhopClient,
  input: z.infer<typeof DeleteReviewSchema>
) {
  return client.delete<{ success: boolean }>(`/reviews/${input.review_id}`);
}
