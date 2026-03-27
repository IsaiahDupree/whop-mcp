import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopUser, WhopAccessCheck } from "../types.js";
import type { PaginatedResponse } from "../client.js";

export const ListUsersSchema = z.object({
  page: z.number().int().min(1).default(1),
  per: z.number().int().min(1).max(100).default(25),
});

export const GetUserSchema = z.object({
  id: z.string().describe("User ID or username"),
});

export const CheckAccessSchema = z.object({
  user_id: z.string().describe("User ID to check"),
  resource_id: z
    .string()
    .describe(
      "Resource ID to check access for (product ID, experience ID, etc.)"
    ),
});

export async function listUsers(
  client: WhopClient,
  input: z.infer<typeof ListUsersSchema>
) {
  return client.get<PaginatedResponse<WhopUser>>("/users", {
    page: input.page,
    per: input.per,
  });
}

export async function getUser(
  client: WhopClient,
  input: z.infer<typeof GetUserSchema>
) {
  return client.get<WhopUser>(`/users/${input.id}`);
}

export async function checkUserAccess(
  client: WhopClient,
  input: z.infer<typeof CheckAccessSchema>
) {
  return client.get<WhopAccessCheck>(
    `/users/${input.user_id}/access/${input.resource_id}`
  );
}
