/**
 * Whop Experiences Tools
 * Experiences are app-specific features attached to products (chat, course, forum, etc.)
 */

import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopExperience } from "../types.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

export const ListExperiencesSchema = z.object({
  product_id: z.string().optional().describe("Filter by product ID"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetExperienceSchema = z.object({
  experience_id: z.string().describe("Experience ID"),
});

export const CreateExperienceSchema = z.object({
  product_id: z.string().describe("Product ID this experience belongs to"),
  name: z.string().describe("Experience name"),
  type: z.string().describe("Experience type (e.g. chat, course, forum, video, link)"),
  config: z.record(z.unknown()).optional().describe("Experience-specific config object"),
});

export const UpdateExperienceSchema = z.object({
  experience_id: z.string().describe("Experience ID"),
  name: z.string().optional().describe("Experience name"),
  config: z.record(z.unknown()).optional().describe("Experience-specific config object"),
});

export const DeleteExperienceSchema = z.object({
  experience_id: z.string().describe("Experience ID"),
});

// ─── Handlers ────────────────────────────────────────────────────────────────

export async function listExperiences(
  client: WhopClient,
  input: z.infer<typeof ListExperiencesSchema>
) {
  return client.get<{ data: WhopExperience[] }>("/experiences", {
    product_id: input.product_id,
    page: input.page,
    per: input.per,
  });
}

export async function getExperience(
  client: WhopClient,
  input: z.infer<typeof GetExperienceSchema>
) {
  return client.get<WhopExperience>(`/experiences/${input.experience_id}`);
}

export async function createExperience(
  client: WhopClient,
  input: z.infer<typeof CreateExperienceSchema>
) {
  return client.post<WhopExperience>("/experiences", input);
}

export async function updateExperience(
  client: WhopClient,
  input: z.infer<typeof UpdateExperienceSchema>
) {
  const { experience_id, ...body } = input;
  return client.patch<WhopExperience>(`/experiences/${experience_id}`, body);
}

export async function deleteExperience(
  client: WhopClient,
  input: z.infer<typeof DeleteExperienceSchema>
) {
  return client.delete<{ success: boolean }>(`/experiences/${input.experience_id}`);
}
