import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopForum, WhopForumPost } from "../types.js";
import type { PaginatedResponse } from "../client.js";

export const ListForumsSchema = z.object({
  product_id: z.string().optional(),
  page: z.number().int().min(1).default(1),
  per: z.number().int().min(1).max(100).default(25),
});

export const ListForumPostsSchema = z.object({
  forum_id: z.string().optional().describe("Filter by forum ID"),
  page: z.number().int().min(1).default(1),
  per: z.number().int().min(1).max(100).default(25),
});

export const GetForumPostSchema = z.object({
  id: z.string().describe("Forum post ID"),
});

export const CreateForumPostSchema = z.object({
  forum_id: z.string().describe("Forum to post in"),
  title: z.string().min(3).max(300).describe("Post title"),
  content: z.string().min(1).describe("Post content (supports Markdown)"),
});

export const UpdateForumPostSchema = z.object({
  id: z.string().describe("Forum post ID"),
  title: z.string().min(3).max(300).optional(),
  content: z.string().min(1).optional(),
});

export async function listForums(
  client: WhopClient,
  input: z.infer<typeof ListForumsSchema>
) {
  return client.get<PaginatedResponse<WhopForum>>("/forums", {
    page: input.page,
    per: input.per,
    ...(input.product_id ? { product_id: input.product_id } : {}),
  });
}

export async function listForumPosts(
  client: WhopClient,
  input: z.infer<typeof ListForumPostsSchema>
) {
  return client.get<PaginatedResponse<WhopForumPost>>("/forum-posts", {
    page: input.page,
    per: input.per,
    ...(input.forum_id ? { forum_id: input.forum_id } : {}),
  });
}

export async function getForumPost(
  client: WhopClient,
  input: z.infer<typeof GetForumPostSchema>
) {
  return client.get<WhopForumPost>(`/forum-posts/${input.id}`);
}

export async function createForumPost(
  client: WhopClient,
  input: z.infer<typeof CreateForumPostSchema>
) {
  return client.post<WhopForumPost>("/forum-posts", input);
}

export async function updateForumPost(
  client: WhopClient,
  input: z.infer<typeof UpdateForumPostSchema>
) {
  const { id, ...body } = input;
  return client.patch<WhopForumPost>(`/forum-posts/${id}`, body);
}
