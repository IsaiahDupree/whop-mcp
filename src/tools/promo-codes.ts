import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopPromoCode } from "../types.js";
import type { PaginatedResponse } from "../client.js";

export const ListPromoCodesSchema = z.object({
  page: z.number().int().min(1).default(1),
  per: z.number().int().min(1).max(100).default(25),
});

export const GetPromoCodeSchema = z.object({
  id: z.string().describe("Promo code ID"),
});

export const CreatePromoCodeSchema = z.object({
  code: z
    .string()
    .min(3)
    .max(50)
    .toUpperCase()
    .describe("Promo code string (e.g. SAVE20)"),
  discount_type: z
    .enum(["flat", "percent"])
    .describe("flat = fixed amount off (cents), percent = percentage off"),
  discount_amount: z
    .number()
    .int()
    .min(1)
    .describe(
      "Discount amount: cents for flat type (e.g. 500 = $5), or percentage (e.g. 20 = 20%)"
    ),
  usage_limit: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe("Max number of uses. Omit for unlimited."),
  expiration_date: z
    .number()
    .int()
    .optional()
    .describe("Unix timestamp for expiration. Omit for no expiry."),
  product_ids: z
    .array(z.string())
    .optional()
    .describe("Restrict to specific product IDs. Omit for all products."),
  plan_ids: z
    .array(z.string())
    .optional()
    .describe("Restrict to specific plan IDs. Omit for all plans."),
});

export const DeletePromoCodeSchema = z.object({
  id: z.string().describe("Promo code ID to delete"),
});

export async function listPromoCodes(
  client: WhopClient,
  input: z.infer<typeof ListPromoCodesSchema>
) {
  return client.get<PaginatedResponse<WhopPromoCode>>("/promo-codes", {
    page: input.page,
    per: input.per,
  });
}

export async function getPromoCode(
  client: WhopClient,
  input: z.infer<typeof GetPromoCodeSchema>
) {
  return client.get<WhopPromoCode>(`/promo-codes/${input.id}`);
}

export async function createPromoCode(
  client: WhopClient,
  input: z.infer<typeof CreatePromoCodeSchema>
) {
  return client.post<WhopPromoCode>("/promo-codes", input);
}

export async function deletePromoCode(
  client: WhopClient,
  input: z.infer<typeof DeletePromoCodeSchema>
) {
  return client.delete<{ deleted: boolean }>(`/promo-codes/${input.id}`);
}
