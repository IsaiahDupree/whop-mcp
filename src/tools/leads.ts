/**
 * Whop Leads Tools
 * Lead capture and management
 */

import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopLead } from "../types.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

export const ListLeadsSchema = z.object({
  product_id: z.string().optional().describe("Filter by product ID"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const CreateLeadSchema = z.object({
  company_id: z.string().describe("Company ID to record the lead for"),
  email: z.string().optional().describe("Lead email address"),
  name: z.string().optional().describe("Lead name"),
  source: z.string().optional().describe("Lead source (e.g. landing_page, social)"),
  metadata: z.record(z.string()).optional().describe("Additional lead metadata"),
});

// ─── Handlers ────────────────────────────────────────────────────────────────

export async function listLeads(
  client: WhopClient,
  input: z.infer<typeof ListLeadsSchema>
) {
  return client.get<{ data: WhopLead[]; pagination: { current_page: number; total_count: number; total_page: number; next_page: number | null } }>("/leads", {
    product_id: input.product_id,
    page: input.page,
    per: input.per,
  });
}

export async function createLead(
  client: WhopClient,
  input: z.infer<typeof CreateLeadSchema>
) {
  return client.post<WhopLead>("/leads", input);
}
