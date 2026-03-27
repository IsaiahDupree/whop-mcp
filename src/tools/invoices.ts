/**
 * Whop Invoices Tools
 * Invoice management — list, get, pay, void
 */

import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopInvoice } from "../types.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

export const ListInvoicesSchema = z.object({
  membership_id: z.string().optional().describe("Filter by membership ID"),
  user_id: z.string().optional().describe("Filter by user ID"),
  status: z
    .enum(["pending", "paid", "past_due", "voided", "draft"])
    .optional()
    .describe("Filter by invoice status"),
  page: z.number().optional().describe("Page number"),
  per: z.number().optional().describe("Items per page (max 50)"),
});

export const GetInvoiceSchema = z.object({
  invoice_id: z.string().describe("Invoice ID"),
});

export const PayInvoiceSchema = z.object({
  invoice_id: z.string().describe("Invoice ID to pay"),
});

export const VoidInvoiceSchema = z.object({
  invoice_id: z.string().describe("Invoice ID to void"),
});

// ─── Handlers ────────────────────────────────────────────────────────────────

export async function listInvoices(
  client: WhopClient,
  input: z.infer<typeof ListInvoicesSchema>
) {
  return client.get<{ data: WhopInvoice[] }>("/invoices", {
    membership_id: input.membership_id,
    user_id: input.user_id,
    status: input.status,
    page: input.page,
    per: input.per,
  });
}

export async function getInvoice(
  client: WhopClient,
  input: z.infer<typeof GetInvoiceSchema>
) {
  return client.get<WhopInvoice>(`/invoices/${input.invoice_id}`);
}

export async function payInvoice(
  client: WhopClient,
  input: z.infer<typeof PayInvoiceSchema>
) {
  return client.post<WhopInvoice>(`/invoices/${input.invoice_id}/pay`);
}

export async function voidInvoice(
  client: WhopClient,
  input: z.infer<typeof VoidInvoiceSchema>
) {
  return client.post<WhopInvoice>(`/invoices/${input.invoice_id}/void`);
}
