import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopWebhook, WhopWebhookEvent } from "../types.js";
import type { PaginatedResponse } from "../client.js";

const WEBHOOK_EVENTS = [
  "membership.activated",
  "membership.deactivated",
  "membership.cancel_at_period_end_changed",
  "payment.created",
  "payment.failed",
  "payment.pending",
  "payment.succeeded",
  "invoice.created",
  "invoice.paid",
  "invoice.past_due",
  "invoice.voided",
  "refund.created",
  "refund.updated",
  "dispute.created",
  "dispute.updated",
  "disputealert.created",
  "entry.approved",
  "entry.created",
  "entry.deleted",
  "entry.denied",
  "verification.succeeded",
  "setupintent.canceled",
  "setupintent.requires_action",
  "setupintent.succeeded",
  "payoutaccount.status_updated",
  "payoutmethod.created",
  "withdrawal.created",
  "withdrawal.updated",
  "courselessoninteraction.completed",
] as const;

const WebhookEventEnum = z.enum(WEBHOOK_EVENTS);

export const ListWebhooksSchema = z.object({
  page: z.number().int().min(1).default(1),
  per: z.number().int().min(1).max(100).default(25),
});

export const GetWebhookSchema = z.object({
  id: z.string().describe("Webhook ID"),
});

export const CreateWebhookSchema = z.object({
  url: z.string().url().describe("HTTPS URL to deliver webhook events to"),
  events: z
    .array(WebhookEventEnum)
    .min(1)
    .describe("List of event types to subscribe to"),
});

export const UpdateWebhookSchema = z.object({
  id: z.string().describe("Webhook ID"),
  url: z.string().url().optional().describe("New delivery URL"),
  events: z
    .array(WebhookEventEnum)
    .min(1)
    .optional()
    .describe("Updated list of event types"),
  active: z.boolean().optional().describe("Enable or disable the webhook"),
});

export const DeleteWebhookSchema = z.object({
  id: z.string().describe("Webhook ID to delete"),
});

export async function listWebhooks(
  client: WhopClient,
  input: z.infer<typeof ListWebhooksSchema>
) {
  return client.get<PaginatedResponse<WhopWebhook>>("/webhooks", {
    page: input.page,
    per: input.per,
  });
}

export async function getWebhook(
  client: WhopClient,
  input: z.infer<typeof GetWebhookSchema>
) {
  return client.get<WhopWebhook>(`/webhooks/${input.id}`);
}

export async function createWebhook(
  client: WhopClient,
  input: z.infer<typeof CreateWebhookSchema>
) {
  if (!input.url.startsWith("https://")) {
    throw new Error("Webhook URL must use HTTPS");
  }
  return client.post<WhopWebhook>("/webhooks", {
    url: input.url,
    events: input.events,
  });
}

export async function updateWebhook(
  client: WhopClient,
  input: z.infer<typeof UpdateWebhookSchema>
) {
  const { id, ...body } = input;
  return client.patch<WhopWebhook>(`/webhooks/${id}`, body);
}

export async function deleteWebhook(
  client: WhopClient,
  input: z.infer<typeof DeleteWebhookSchema>
) {
  return client.delete<{ deleted: boolean }>(`/webhooks/${input.id}`);
}

export { WEBHOOK_EVENTS };
