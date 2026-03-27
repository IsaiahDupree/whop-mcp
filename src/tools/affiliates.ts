import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopAffiliate } from "../types.js";
import type { PaginatedResponse } from "../client.js";

export const ListAffiliatesSchema = z.object({
  status: z.enum(["active", "archived"]).optional(),
  page: z.number().int().min(1).default(1),
  per: z.number().int().min(1).max(100).default(25),
});

export const GetAffiliateSchema = z.object({
  id: z.string().describe("Affiliate ID"),
});

export const CreateAffiliateSchema = z.object({
  user_id: z.string().describe("User ID to make an affiliate"),
  commission_percentage: z
    .number()
    .min(0)
    .max(100)
    .describe("Commission percentage (0-100)"),
});

export const ArchiveAffiliateSchema = z.object({
  id: z.string().describe("Affiliate ID to archive"),
});

export const UnarchiveAffiliateSchema = z.object({
  id: z.string().describe("Affiliate ID to unarchive"),
});

export async function listAffiliates(
  client: WhopClient,
  input: z.infer<typeof ListAffiliatesSchema>
) {
  return client.get<PaginatedResponse<WhopAffiliate>>("/affiliates", {
    page: input.page,
    per: input.per,
    ...(input.status ? { status: input.status } : {}),
  });
}

export async function getAffiliate(
  client: WhopClient,
  input: z.infer<typeof GetAffiliateSchema>
) {
  return client.get<WhopAffiliate>(`/affiliates/${input.id}`);
}

export async function createAffiliate(
  client: WhopClient,
  input: z.infer<typeof CreateAffiliateSchema>
) {
  return client.post<WhopAffiliate>("/affiliates", input);
}

export async function archiveAffiliate(
  client: WhopClient,
  input: z.infer<typeof ArchiveAffiliateSchema>
) {
  return client.post<WhopAffiliate>(`/affiliates/${input.id}/archive`);
}

export async function unarchiveAffiliate(
  client: WhopClient,
  input: z.infer<typeof UnarchiveAffiliateSchema>
) {
  return client.post<WhopAffiliate>(`/affiliates/${input.id}/unarchive`);
}
