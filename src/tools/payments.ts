import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopPayment } from "../types.js";
import type { PaginatedResponse } from "../client.js";

export const ListPaymentsSchema = z.object({
  membership_id: z.string().optional().describe("Filter by membership ID"),
  user_id: z.string().optional().describe("Filter by user ID"),
  status: z
    .enum([
      "pending",
      "succeeded",
      "failed",
      "refunded",
      "partially_refunded",
      "voided",
    ])
    .optional()
    .describe("Filter by payment status"),
  page: z.number().int().min(1).default(1),
  per: z.number().int().min(1).max(100).default(25),
});

export const GetPaymentSchema = z.object({
  id: z.string().describe("Payment ID"),
});

export const RefundPaymentSchema = z.object({
  id: z.string().describe("Payment ID to refund"),
  amount: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe("Partial refund amount in cents. Omit for full refund."),
  reason: z
    .enum([
      "duplicate",
      "fraudulent",
      "requested_by_customer",
      "other",
    ])
    .optional()
    .describe("Reason for refund"),
});

export const RetryPaymentSchema = z.object({
  id: z.string().describe("Failed payment ID to retry"),
});

export const VoidPaymentSchema = z.object({
  id: z.string().describe("Payment ID to void (uncaptured only)"),
});

export async function listPayments(
  client: WhopClient,
  input: z.infer<typeof ListPaymentsSchema>
) {
  return client.get<PaginatedResponse<WhopPayment>>("/payments", {
    page: input.page,
    per: input.per,
    ...(input.membership_id ? { membership_id: input.membership_id } : {}),
    ...(input.user_id ? { user_id: input.user_id } : {}),
    ...(input.status ? { "status[]": input.status } : {}),
  });
}

export async function getPayment(
  client: WhopClient,
  input: z.infer<typeof GetPaymentSchema>
) {
  return client.get<WhopPayment>(`/payments/${input.id}`);
}

export async function refundPayment(
  client: WhopClient,
  input: z.infer<typeof RefundPaymentSchema>
) {
  const { id, ...body } = input;
  return client.post<WhopPayment>(`/payments/${id}/refund`, body);
}

export async function retryPayment(
  client: WhopClient,
  input: z.infer<typeof RetryPaymentSchema>
) {
  return client.post<WhopPayment>(`/payments/${input.id}/retry`);
}

export async function voidPayment(
  client: WhopClient,
  input: z.infer<typeof VoidPaymentSchema>
) {
  return client.post<WhopPayment>(`/payments/${input.id}/void`);
}
