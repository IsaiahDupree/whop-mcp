import { z } from "zod";
import type { WhopClient } from "../client.js";
import type {
  WhopMembership,
  WhopMembershipStatus,
} from "../types.js";
import type { PaginatedResponse } from "../client.js";

// ─── Schemas ──────────────────────────────────────────────────────────────

export const ListMembershipsSchema = z.object({
  status: z
    .enum([
      "trialing",
      "active",
      "past_due",
      "completed",
      "canceled",
      "expired",
      "unresolved",
      "drafted",
      "canceling",
    ])
    .optional()
    .describe("Filter by membership status"),
  product_id: z.string().optional().describe("Filter by product ID"),
  plan_id: z.string().optional().describe("Filter by plan ID"),
  user_id: z.string().optional().describe("Filter by user ID"),
  page: z.number().int().min(1).default(1).describe("Page number"),
  per: z.number().int().min(1).max(100).default(25).describe("Results per page"),
});

export const GetMembershipSchema = z.object({
  id: z.string().describe("Membership ID"),
});

export const UpdateMembershipSchema = z.object({
  id: z.string().describe("Membership ID"),
  metadata: z
    .record(z.string())
    .optional()
    .describe("Key-value metadata to attach"),
});

export const CancelMembershipSchema = z.object({
  id: z.string().describe("Membership ID to cancel"),
});

export const UncancelMembershipSchema = z.object({
  id: z.string().describe("Membership ID to uncancel"),
});

export const PauseMembershipSchema = z.object({
  id: z.string().describe("Membership ID to pause"),
});

export const ResumeMembershipSchema = z.object({
  id: z.string().describe("Membership ID to resume"),
});

export const AddFreeDaysSchema = z.object({
  id: z.string().describe("Membership ID"),
  days: z
    .number()
    .int()
    .min(1)
    .max(365)
    .describe("Number of free days to add (1-365)"),
});

// ─── Handlers ─────────────────────────────────────────────────────────────

export async function listMemberships(
  client: WhopClient,
  input: z.infer<typeof ListMembershipsSchema>
) {
  const params: Record<string, string | number | undefined> = {
    page: input.page,
    per: input.per,
  };
  if (input.status) params["status[]"] = input.status;
  if (input.product_id) params["product_id"] = input.product_id;
  if (input.plan_id) params["plan_id"] = input.plan_id;
  if (input.user_id) params["user_id"] = input.user_id;

  return client.get<PaginatedResponse<WhopMembership>>("/memberships", params);
}

export async function getMembership(
  client: WhopClient,
  input: z.infer<typeof GetMembershipSchema>
) {
  return client.get<WhopMembership>(`/memberships/${input.id}`);
}

export async function updateMembership(
  client: WhopClient,
  input: z.infer<typeof UpdateMembershipSchema>
) {
  const { id, ...body } = input;
  return client.patch<WhopMembership>(`/memberships/${id}`, body);
}

export async function cancelMembership(
  client: WhopClient,
  input: z.infer<typeof CancelMembershipSchema>
) {
  return client.post<WhopMembership>(`/memberships/${input.id}/cancel`);
}

export async function uncancelMembership(
  client: WhopClient,
  input: z.infer<typeof UncancelMembershipSchema>
) {
  return client.post<WhopMembership>(`/memberships/${input.id}/uncancel`);
}

export async function pauseMembership(
  client: WhopClient,
  input: z.infer<typeof PauseMembershipSchema>
) {
  return client.post<WhopMembership>(`/memberships/${input.id}/pause`);
}

export async function resumeMembership(
  client: WhopClient,
  input: z.infer<typeof ResumeMembershipSchema>
) {
  return client.post<WhopMembership>(`/memberships/${input.id}/resume`);
}

export async function addFreeDays(
  client: WhopClient,
  input: z.infer<typeof AddFreeDaysSchema>
) {
  return client.post<WhopMembership>(`/memberships/${input.id}/add-free-days`, {
    days: input.days,
  });
}
