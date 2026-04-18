import { z } from "zod";
import type { WhopClient } from "../client.js";
import type { WhopOrder, WhopOrderStatus } from "../types.js";
import type { PaginatedResponse } from "../client.js";

// ─── List Orders ──────────────────────────────────────────────────────────

export const ListOrdersSchema = z.object({
  status: z
    .enum(["pending", "processing", "shipped", "delivered", "cancelled", "refunded"])
    .optional()
    .describe("Filter by order status"),
  customer_id: z.string().optional().describe("Filter by customer ID"),
  page: z.number().int().min(1).default(1).describe("Page number"),
  per: z.number().int().min(1).max(100).default(25).describe("Items per page"),
  sort: z
    .enum(["created_at", "updated_at", "total"])
    .default("created_at")
    .describe("Sort field"),
  direction: z.enum(["asc", "desc"]).default("desc").describe("Sort direction"),
});

export async function listOrders(
  client: WhopClient,
  input: z.infer<typeof ListOrdersSchema>
) {
  const params: Record<string, string | number> = {
    page: input.page,
    per: input.per,
    sort: input.sort,
    direction: input.direction,
  };

  if (input.status) {
    params["status[]"] = input.status;
  }

  if (input.customer_id) {
    params["customer_id[]"] = input.customer_id;
  }

  return client.get<PaginatedResponse<WhopOrder>>("/orders", params);
}

// ─── Get Order Details ────────────────────────────────────────────────────

export const GetOrderSchema = z.object({
  id: z.string().describe("Order ID"),
});

export async function getOrder(
  client: WhopClient,
  input: z.infer<typeof GetOrderSchema>
) {
  return client.get<WhopOrder>(`/orders/${input.id}`);
}

// ─── Create Order ────────────────────────────────────────────────────────

export const CreateOrderSchema = z.object({
  customer_id: z.string().describe("Customer ID"),
  items: z
    .array(
      z.object({
        product_id: z.string(),
        quantity: z.number().int().min(1),
        price: z.number().int().describe("Price in cents"),
      })
    )
    .min(1)
    .describe("Order items"),
  notes: z.string().optional().describe("Order notes"),
});

export async function createOrder(
  client: WhopClient,
  input: z.infer<typeof CreateOrderSchema>
) {
  return client.post<WhopOrder>("/orders", input);
}

// ─── Update Order Status ──────────────────────────────────────────────────

export const UpdateOrderStatusSchema = z.object({
  id: z.string().describe("Order ID"),
  status: z
    .enum(["pending", "processing", "shipped", "delivered", "cancelled", "refunded"])
    .describe("New order status"),
  tracking_number: z.string().optional().describe("Tracking number if shipped"),
});

export async function updateOrderStatus(
  client: WhopClient,
  input: z.infer<typeof UpdateOrderStatusSchema>
) {
  const body: Record<string, unknown> = { status: input.status };

  if (input.tracking_number) {
    body.tracking_number = input.tracking_number;
  }

  return client.patch<WhopOrder>(`/orders/${input.id}`, body);
}

// ─── Order Fulfillment ────────────────────────────────────────────────────

export const UpdateOrderFulfillmentSchema = z.object({
  id: z.string().describe("Order ID"),
  tracking_number: z.string().describe("Shipping tracking number"),
  carrier: z.string().optional().describe("Shipping carrier name"),
  estimated_delivery: z.string().optional().describe("ISO 8601 estimated delivery date"),
});

export async function updateOrderFulfillment(
  client: WhopClient,
  input: z.infer<typeof UpdateOrderFulfillmentSchema>
) {
  const body: Record<string, unknown> = {
    tracking_number: input.tracking_number,
    status: "shipped",
  };

  if (input.carrier) {
    body.carrier = input.carrier;
  }

  if (input.estimated_delivery) {
    body.estimated_delivery = input.estimated_delivery;
  }

  return client.patch<WhopOrder>(`/orders/${input.id}`, body);
}
