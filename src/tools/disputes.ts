/**
 * Whop Disputes Tools
 * Dispute and dispute alert management
 */

import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopDispute, WhopDisputeAlert } from "../types.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

export const ListDisputesSchema = z.object({
  payment_id: z.string().optional().describe("Filter by payment ID"),
  status: z.string().optional().describe("Filter by dispute status"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetDisputeSchema = z.object({
  dispute_id: z.string().describe("Dispute ID"),
});

export const ListDisputeAlertsSchema = z.object({
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetDisputeAlertSchema = z.object({
  alert_id: z.string().describe("Dispute alert ID"),
});

// ─── Handlers ────────────────────────────────────────────────────────────────

export async function listDisputes(
  client: WhopClient,
  input: z.infer<typeof ListDisputesSchema>
) {
  return client.get<{ data: WhopDispute[] }>("/disputes", {
    payment_id: input.payment_id,
    status: input.status,
    page: input.page,
    per: input.per,
  });
}

export async function getDispute(
  client: WhopClient,
  input: z.infer<typeof GetDisputeSchema>
) {
  return client.get<WhopDispute>(`/disputes/${input.dispute_id}`);
}

export async function listDisputeAlerts(
  client: WhopClient,
  input: z.infer<typeof ListDisputeAlertsSchema>
) {
  return client.get<{ data: WhopDisputeAlert[]; pagination: { current_page: number; total_count: number; total_page: number; next_page: number | null } }>("/dispute_alerts", {
    page: input.page,
    per: input.per,
  });
}

export async function getDisputeAlert(
  client: WhopClient,
  input: z.infer<typeof GetDisputeAlertSchema>
) {
  return client.get<WhopDisputeAlert>(`/dispute_alerts/${input.alert_id}`);
}
