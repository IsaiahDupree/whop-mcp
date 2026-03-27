import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopProduct } from "../types.js";
import type { PaginatedResponse } from "../client.js";

export const ListProductsSchema = z.object({
  visibility: z
    .enum(["visible", "hidden", "archived"])
    .optional()
    .describe("Filter by visibility"),
  page: z.number().int().min(1).default(1),
  per: z.number().int().min(1).max(100).default(25),
});

export const GetProductSchema = z.object({
  id: z.string().describe("Product ID or route slug"),
});

export const CreateProductSchema = z.object({
  name: z.string().min(1).describe("Product name"),
  headline: z.string().optional().describe("Short headline"),
  description: z.string().optional().describe("Full product description"),
  visibility: z
    .enum(["visible", "hidden"])
    .default("hidden")
    .describe("Visibility — start hidden until ready"),
});

export const UpdateProductSchema = z.object({
  id: z.string().describe("Product ID"),
  name: z.string().min(1).optional(),
  headline: z.string().optional(),
  description: z.string().optional(),
  visibility: z.enum(["visible", "hidden", "archived"]).optional(),
});

export const DeleteProductSchema = z.object({
  id: z.string().describe("Product ID to delete"),
});

export async function listProducts(
  client: WhopClient,
  input: z.infer<typeof ListProductsSchema>
) {
  return client.get<PaginatedResponse<WhopProduct>>("/products", {
    page: input.page,
    per: input.per,
    ...(input.visibility ? { "visibility[]": input.visibility } : {}),
  });
}

export async function getProduct(
  client: WhopClient,
  input: z.infer<typeof GetProductSchema>
) {
  return client.get<WhopProduct>(`/products/${input.id}`);
}

export async function createProduct(
  client: WhopClient,
  input: z.infer<typeof CreateProductSchema>
) {
  return client.post<WhopProduct>("/products", input);
}

export async function updateProduct(
  client: WhopClient,
  input: z.infer<typeof UpdateProductSchema>
) {
  const { id, ...body } = input;
  return client.patch<WhopProduct>(`/products/${id}`, body);
}

export async function deleteProduct(
  client: WhopClient,
  input: z.infer<typeof DeleteProductSchema>
) {
  return client.delete<{ deleted: boolean }>(`/products/${input.id}`);
}
