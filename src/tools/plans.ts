import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopPlan } from "../types.js";
import type { PaginatedResponse } from "../client.js";

export const ListPlansSchema = z.object({
  product_id: z.string().optional().describe("Filter by product ID"),
  visibility: z
    .enum(["visible", "hidden", "archived"])
    .optional()
    .describe("Filter by visibility"),
  plan_type: z
    .enum(["one_time", "renewal", "trial"])
    .optional()
    .describe("Filter by plan type"),
  page: z.number().int().min(1).default(1),
  per: z.number().int().min(1).max(100).default(25),
});

export const GetPlanSchema = z.object({
  id: z.string().describe("Plan ID"),
});

export const CreatePlanSchema = z.object({
  product_id: z.string().describe("Product this plan belongs to"),
  plan_type: z
    .enum(["one_time", "renewal", "trial"])
    .describe("Plan billing type"),
  price: z.number().int().min(0).describe("Price in cents (e.g. 999 = $9.99)"),
  currency: z.string().length(3).default("usd").describe("ISO 4217 currency"),
  billing_period: z
    .enum(["daily", "weekly", "monthly", "quarterly", "yearly"])
    .optional()
    .describe("Required for renewal plans"),
  renewal_price: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe("Renewal price if different from initial"),
  trial_period_days: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe("Free trial days"),
  visibility: z.enum(["visible", "hidden"]).default("visible"),
  stock: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe("Limit number of memberships"),
  release_method: z
    .enum(["immediate", "waitlist"])
    .default("immediate")
    .describe("Immediate purchase or waitlist gate"),
});

export const UpdatePlanSchema = z.object({
  id: z.string().describe("Plan ID"),
  price: z.number().int().min(0).optional(),
  renewal_price: z.number().int().min(0).optional(),
  visibility: z.enum(["visible", "hidden", "archived"]).optional(),
  stock: z.number().int().min(1).optional(),
});

export const DeletePlanSchema = z.object({
  id: z.string().describe("Plan ID to delete"),
});

export async function listPlans(
  client: WhopClient,
  input: z.infer<typeof ListPlansSchema>
) {
  return client.get<PaginatedResponse<WhopPlan>>("/plans", {
    page: input.page,
    per: input.per,
    ...(input.product_id ? { product_id: input.product_id } : {}),
    ...(input.visibility ? { "visibility[]": input.visibility } : {}),
    ...(input.plan_type ? { "plan_types[]": input.plan_type } : {}),
  });
}

export async function getPlan(
  client: WhopClient,
  input: z.infer<typeof GetPlanSchema>
) {
  return client.get<WhopPlan>(`/plans/${input.id}`);
}

export async function createPlan(
  client: WhopClient,
  input: z.infer<typeof CreatePlanSchema>
) {
  return client.post<WhopPlan>("/plans", input);
}

export async function updatePlan(
  client: WhopClient,
  input: z.infer<typeof UpdatePlanSchema>
) {
  const { id, ...body } = input;
  return client.patch<WhopPlan>(`/plans/${id}`, body);
}

export async function deletePlan(
  client: WhopClient,
  input: z.infer<typeof DeletePlanSchema>
) {
  return client.delete<{ deleted: boolean }>(`/plans/${input.id}`);
}
