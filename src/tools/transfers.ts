/**
 * Whop Transfers Tools
 * Token/fund transfer management between users
 */

import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopTransfer } from "../types.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

export const ListTransfersSchema = z.object({
  user_id: z.string().optional().describe("Filter by user ID (sender or recipient)"),
  status: z.string().optional().describe("Filter by transfer status"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetTransferSchema = z.object({
  transfer_id: z.string().describe("Transfer ID"),
});

export const CreateTransferSchema = z.object({
  to_user_id: z.string().describe("Recipient user ID"),
  amount: z.number().describe("Transfer amount in cents"),
  currency: z.string().default("usd").describe("ISO 4217 currency code (default: usd)"),
  note: z.string().optional().describe("Optional note/memo for the transfer"),
});

// ─── Handlers ────────────────────────────────────────────────────────────────

export async function listTransfers(
  client: WhopClient,
  input: z.infer<typeof ListTransfersSchema>
) {
  return client.get<{ data: WhopTransfer[] }>("/transfers", {
    user_id: input.user_id,
    status: input.status,
    page: input.page,
    per: input.per,
  });
}

export async function getTransfer(
  client: WhopClient,
  input: z.infer<typeof GetTransferSchema>
) {
  return client.get<WhopTransfer>(`/transfers/${input.transfer_id}`);
}

export async function createTransfer(
  client: WhopClient,
  input: z.infer<typeof CreateTransferSchema>
) {
  return client.post<WhopTransfer>("/transfers", input);
}
