/**
 * Whop Entries Tools
 * Waitlist entry management — list, get, approve, deny
 */

import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopEntry } from "../types.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

export const ListEntriesSchema = z.object({
  product_id: z.string().optional().describe("Filter by product ID"),
  plan_id: z.string().optional().describe("Filter by plan ID"),
  status: z
    .enum(["pending", "approved", "denied"])
    .optional()
    .describe("Filter by entry status"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetEntrySchema = z.object({
  entry_id: z.string().describe("Entry ID"),
});

export const ApproveEntrySchema = z.object({
  entry_id: z.string().describe("Entry ID to approve"),
});

export const DenyEntrySchema = z.object({
  entry_id: z.string().describe("Entry ID to deny"),
});

// ─── Handlers ────────────────────────────────────────────────────────────────

export async function listEntries(
  client: WhopClient,
  input: z.infer<typeof ListEntriesSchema>
) {
  return client.get<{ data: WhopEntry[] }>("/entries", {
    product_id: input.product_id,
    plan_id: input.plan_id,
    status: input.status,
    page: input.page,
    per: input.per,
  });
}

export async function getEntry(
  client: WhopClient,
  input: z.infer<typeof GetEntrySchema>
) {
  return client.get<WhopEntry>(`/entries/${input.entry_id}`);
}

export async function approveEntry(
  client: WhopClient,
  input: z.infer<typeof ApproveEntrySchema>
) {
  return client.post<WhopEntry>(`/entries/${input.entry_id}/approve`);
}

export async function denyEntry(
  client: WhopClient,
  input: z.infer<typeof DenyEntrySchema>
) {
  return client.post<WhopEntry>(`/entries/${input.entry_id}/deny`);
}
