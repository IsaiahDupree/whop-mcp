import { z } from "zod";
import type { WhopClient } from "../client.js";

// ─── Product Variants ────────────────────────────────────────────────────

export const ListProductVariantsSchema = z.object({
  product_id: z.string().describe("Product ID"),
  page: z.number().int().min(1).default(1).describe("Page number"),
  per: z.number().int().min(1).max(100).default(25).describe("Items per page"),
});

export async function listProductVariants(
  client: WhopClient,
  input: z.infer<typeof ListProductVariantsSchema>
) {
  return client.get(`/products/${input.product_id}/variants`, {
    page: input.page,
    per: input.per,
  });
}

export const GetProductVariantSchema = z.object({
  product_id: z.string().describe("Product ID"),
  variant_id: z.string().describe("Variant ID"),
});

export async function getProductVariant(
  client: WhopClient,
  input: z.infer<typeof GetProductVariantSchema>
) {
  return client.get(`/products/${input.product_id}/variants/${input.variant_id}`);
}

export const CreateProductVariantSchema = z.object({
  product_id: z.string().describe("Product ID"),
  name: z.string().min(1).describe("Variant name (e.g., 'Blue - Small')"),
  value: z.string().describe("Variant value"),
  sku: z.string().optional().describe("SKU for this variant"),
});

export async function createProductVariant(
  client: WhopClient,
  input: z.infer<typeof CreateProductVariantSchema>
) {
  const { product_id, ...body } = input;
  return client.post(`/products/${product_id}/variants`, body);
}

export const UpdateProductVariantSchema = z.object({
  product_id: z.string().describe("Product ID"),
  variant_id: z.string().describe("Variant ID"),
  name: z.string().optional().describe("Variant name"),
  value: z.string().optional().describe("Variant value"),
  sku: z.string().optional().describe("SKU"),
});

export async function updateProductVariant(
  client: WhopClient,
  input: z.infer<typeof UpdateProductVariantSchema>
) {
  const { product_id, variant_id, ...body } = input;
  return client.patch(`/products/${product_id}/variants/${variant_id}`, body);
}

export const DeleteProductVariantSchema = z.object({
  product_id: z.string().describe("Product ID"),
  variant_id: z.string().describe("Variant ID"),
});

export async function deleteProductVariant(
  client: WhopClient,
  input: z.infer<typeof DeleteProductVariantSchema>
) {
  return client.delete(
    `/products/${input.product_id}/variants/${input.variant_id}`
  );
}

// ─── Product Pricing ────────────────────────────────────────────────────

export const GetProductPriceSchema = z.object({
  product_id: z.string().describe("Product ID"),
});

export async function getProductPrice(
  client: WhopClient,
  input: z.infer<typeof GetProductPriceSchema>
) {
  return client.get(`/products/${input.product_id}/pricing`);
}

export const UpdateProductPriceSchema = z.object({
  product_id: z.string().describe("Product ID"),
  price: z.number().int().min(0).describe("Price in cents"),
  original_price: z
    .number()
    .int()
    .optional()
    .describe("Original/list price for showing discount"),
});

export async function updateProductPrice(
  client: WhopClient,
  input: z.infer<typeof UpdateProductPriceSchema>
) {
  const { product_id, ...body } = input;
  return client.patch(`/products/${product_id}/pricing`, body);
}

export const ApplyProductDiscountSchema = z.object({
  product_id: z.string().describe("Product ID"),
  discount_type: z
    .enum(["percentage", "fixed"])
    .describe("Discount type"),
  discount_value: z.number().min(0).describe("Discount value (% or cents)"),
  expires_at: z
    .string()
    .optional()
    .describe("ISO 8601 expiry date for discount"),
});

export async function applyProductDiscount(
  client: WhopClient,
  input: z.infer<typeof ApplyProductDiscountSchema>
) {
  const { product_id, ...body } = input;
  return client.post(`/products/${product_id}/discounts`, body);
}

export const ManagePricingTiersSchema = z.object({
  product_id: z.string().describe("Product ID"),
  tiers: z
    .array(
      z.object({
        min_quantity: z.number().int().min(1),
        max_quantity: z.number().int().optional(),
        price: z.number().int().min(0).describe("Price in cents"),
      })
    )
    .describe("Pricing tier definitions"),
});

export async function managePricingTiers(
  client: WhopClient,
  input: z.infer<typeof ManagePricingTiersSchema>
) {
  const { product_id, ...body } = input;
  return client.patch(`/products/${product_id}/pricing-tiers`, body);
}

// ─── Product Inventory ──────────────────────────────────────────────────

export const GetProductInventorySchema = z.object({
  product_id: z.string().describe("Product ID"),
  variant_id: z.string().optional().describe("Variant ID for variant-specific inventory"),
});

export async function getProductInventory(
  client: WhopClient,
  input: z.infer<typeof GetProductInventorySchema>
) {
  const path = input.variant_id
    ? `/products/${input.product_id}/variants/${input.variant_id}/inventory`
    : `/products/${input.product_id}/inventory`;

  return client.get(path);
}

export const UpdateProductInventorySchema = z.object({
  product_id: z.string().describe("Product ID"),
  quantity: z.number().int().min(0).describe("New inventory quantity"),
  variant_id: z.string().optional().describe("Variant ID for variant-specific inventory"),
});

export async function updateProductInventory(
  client: WhopClient,
  input: z.infer<typeof UpdateProductInventorySchema>
) {
  const { product_id, variant_id, ...body } = input;

  const path = variant_id
    ? `/products/${product_id}/variants/${variant_id}/inventory`
    : `/products/${product_id}/inventory`;

  return client.patch(path, body);
}

export const SetLowStockWarningSchema = z.object({
  product_id: z.string().describe("Product ID"),
  low_stock_threshold: z
    .number()
    .int()
    .min(0)
    .describe("Quantity threshold below which to trigger low stock warning"),
  variant_id: z.string().optional().describe("Variant ID for variant-specific threshold"),
});

export async function setLowStockWarning(
  client: WhopClient,
  input: z.infer<typeof SetLowStockWarningSchema>
) {
  const { product_id, variant_id, ...body } = input;

  const path = variant_id
    ? `/products/${product_id}/variants/${variant_id}/inventory-alert`
    : `/products/${product_id}/inventory-alert`;

  return client.patch(path, body);
}

export const HandleOutOfStockSchema = z.object({
  product_id: z.string().describe("Product ID"),
  action: z
    .enum(["hide", "waitlist", "notify"])
    .describe("Action when out of stock: hide from catalog, enable waitlist, or notify customers"),
  variant_id: z.string().optional().describe("Variant ID for variant-specific setting"),
});

export async function handleOutOfStock(
  client: WhopClient,
  input: z.infer<typeof HandleOutOfStockSchema>
) {
  const { product_id, variant_id, ...body } = input;

  const path = variant_id
    ? `/products/${product_id}/variants/${variant_id}/stock-action`
    : `/products/${product_id}/stock-action`;

  return client.patch(path, body);
}
