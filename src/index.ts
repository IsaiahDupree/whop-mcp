#!/usr/bin/env node
/**
 * Whop MCP Server
 * Model Context Protocol server for full Whop API automation
 *
 * Usage:
 *   WHOP_API_KEY=your_key node dist/index.js
 *
 * Claude Desktop config:
 *   {
 *     "mcpServers": {
 *       "whop": {
 *         "command": "node",
 *         "args": ["/path/to/whop-mcp/dist/index.js"],
 *         "env": { "WHOP_API_KEY": "your_key" }
 *       }
 *     }
 *   }
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { z, ZodError } from "zod";

import { createWhopClient, WHOP_BASE_URL } from "./client.js";
import {
  WhopError,
  WhopAuthError,
  WhopForbiddenError,
  WhopNotFoundError,
  WhopValidationError,
  WhopRateLimitError,
  WhopNetworkError,
} from "./errors.js";
import { getHealthStatus } from "./health.js";
import { createServer } from "http";

// Tool imports
import {
  ListMembershipsSchema, GetMembershipSchema, UpdateMembershipSchema,
  CancelMembershipSchema, UncancelMembershipSchema, PauseMembershipSchema,
  ResumeMembershipSchema, AddFreeDaysSchema,
  listMemberships, getMembership, updateMembership,
  cancelMembership, uncancelMembership, pauseMembership,
  resumeMembership, addFreeDays,
} from "./tools/memberships.js";

import {
  ListProductsSchema, GetProductSchema, CreateProductSchema,
  UpdateProductSchema, DeleteProductSchema,
  listProducts, getProduct, createProduct, updateProduct, deleteProduct,
} from "./tools/products.js";

import {
  ListProductVariantsSchema, GetProductVariantSchema, CreateProductVariantSchema,
  UpdateProductVariantSchema, DeleteProductVariantSchema,
  GetProductPriceSchema, UpdateProductPriceSchema, ApplyProductDiscountSchema,
  ManagePricingTiersSchema,
  GetProductInventorySchema, UpdateProductInventorySchema, SetLowStockWarningSchema,
  HandleOutOfStockSchema,
  listProductVariants, getProductVariant, createProductVariant, updateProductVariant,
  deleteProductVariant,
  getProductPrice, updateProductPrice, applyProductDiscount, managePricingTiers,
  getProductInventory, updateProductInventory, setLowStockWarning, handleOutOfStock,
} from "./tools/product-management.js";

import {
  ListPlansSchema, GetPlanSchema, CreatePlanSchema,
  UpdatePlanSchema, DeletePlanSchema,
  listPlans, getPlan, createPlan, updatePlan, deletePlan,
} from "./tools/plans.js";

import {
  ListPaymentsSchema, GetPaymentSchema, RefundPaymentSchema,
  RetryPaymentSchema, VoidPaymentSchema,
  listPayments, getPayment, refundPayment, retryPayment, voidPayment,
} from "./tools/payments.js";

import {
  ListOrdersSchema, GetOrderSchema, CreateOrderSchema, UpdateOrderStatusSchema,
  UpdateOrderFulfillmentSchema,
  listOrders, getOrder, createOrder, updateOrderStatus, updateOrderFulfillment,
} from "./tools/orders.js";

import {
  ListUsersSchema, GetUserSchema, CheckAccessSchema,
  listUsers, getUser, checkUserAccess,
} from "./tools/users.js";

import {
  ListMessagesSchema, SendMessageSchema, UpdateMessageSchema,
  DeleteMessageSchema, ListChatChannelsSchema, GetChatChannelSchema,
  CreateDmChannelSchema, SendDmSchema, SendNotificationSchema,
  listMessages, sendMessage, updateMessage, deleteMessage,
  listChatChannels, getChatChannel, createDmChannel, sendDm,
  sendNotification,
} from "./tools/messaging.js";

import {
  ListWebhooksSchema, GetWebhookSchema, CreateWebhookSchema,
  UpdateWebhookSchema, DeleteWebhookSchema, WEBHOOK_EVENTS,
  listWebhooks, getWebhook, createWebhook, updateWebhook, deleteWebhook,
} from "./tools/webhooks.js";

import {
  ListPromoCodesSchema, GetPromoCodeSchema, CreatePromoCodeSchema,
  DeletePromoCodeSchema,
  listPromoCodes, getPromoCode, createPromoCode, deletePromoCode,
} from "./tools/promo-codes.js";

import {
  DescribeStatsSchema, GetMetricStatsSchema, GetRawStatsSchema,
  QuerySqlStatsSchema,
  describeStats, getMetricStats, getRawStats, querySqlStats,
} from "./tools/stats.js";

import {
  ListForumsSchema, ListForumPostsSchema, GetForumPostSchema,
  CreateForumPostSchema, UpdateForumPostSchema,
  listForums, listForumPosts, getForumPost, createForumPost, updateForumPost,
} from "./tools/forums.js";

import {
  ListAffiliatesSchema, GetAffiliateSchema, CreateAffiliateSchema,
  ArchiveAffiliateSchema, UnarchiveAffiliateSchema,
  listAffiliates, getAffiliate, createAffiliate, archiveAffiliate,
  unarchiveAffiliate,
} from "./tools/affiliates.js";

import {
  ListCompaniesSchema, GetCompanySchema, UpdateCompanySchema, GetMyCompanySchema,
  listCompanies, getCompany, updateCompany, getMyCompany,
} from "./tools/companies.js";

import {
  ListCoursesSchema, GetCourseSchema, CreateCourseSchema, UpdateCourseSchema, DeleteCourseSchema,
  ListCourseChaptersSchema, GetCourseChapterSchema, CreateCourseChapterSchema,
  UpdateCourseChapterSchema, DeleteCourseChapterSchema,
  ListCourseLessonsSchema, GetCourseLessonSchema, CreateCourseLessonSchema,
  UpdateCourseLessonSchema, DeleteCourseLessonSchema, ListCourseStudentsSchema,
  listCourses, getCourse, createCourse, updateCourse, deleteCourse,
  listCourseChapters, getCourseChapter, createCourseChapter, updateCourseChapter, deleteCourseChapter,
  listCourseLessons, getCourseLesson, createCourseLesson, updateCourseLesson, deleteCourseLesson,
  listCourseStudents,
} from "./tools/courses.js";

import {
  ListExperiencesSchema, GetExperienceSchema, CreateExperienceSchema,
  UpdateExperienceSchema, DeleteExperienceSchema,
  listExperiences, getExperience, createExperience, updateExperience, deleteExperience,
} from "./tools/experiences.js";

import {
  ListInvoicesSchema, GetInvoiceSchema, PayInvoiceSchema, VoidInvoiceSchema,
  listInvoices, getInvoice, payInvoice, voidInvoice,
} from "./tools/invoices.js";

import {
  ListReviewsSchema, GetReviewSchema, CreateReviewSchema, UpdateReviewSchema, DeleteReviewSchema,
  listReviews, getReview, createReview, updateReview, deleteReview,
} from "./tools/reviews.js";

import {
  ListDisputesSchema, GetDisputeSchema, ListDisputeAlertsSchema, GetDisputeAlertSchema,
  listDisputes, getDispute, listDisputeAlerts, getDisputeAlert,
} from "./tools/disputes.js";

import {
  ListEntriesSchema, GetEntrySchema, ApproveEntrySchema, DenyEntrySchema,
  listEntries, getEntry, approveEntry, denyEntry,
} from "./tools/entries.js";

import {
  ListTransfersSchema, GetTransferSchema, CreateTransferSchema,
  listTransfers, getTransfer, createTransfer,
} from "./tools/transfers.js";

import {
  ListLeadsSchema, CreateLeadSchema,
  listLeads, createLead,
} from "./tools/leads.js";

import {
  ListAdCampaignsSchema, GetAdCampaignSchema, CreateAdCampaignSchema,
  UpdateAdCampaignSchema, PauseAdCampaignSchema, UnpauseAdCampaignSchema,
  ListAdGroupsSchema, GetAdGroupSchema, CreateAdGroupSchema, UpdateAdGroupSchema, DeleteAdGroupSchema,
  ListAdsSchema, GetAdSchema, CreateAdSchema,
  listAdCampaigns, getAdCampaign, createAdCampaign, updateAdCampaign,
  pauseAdCampaign, unpauseAdCampaign,
  listAdGroups, getAdGroup, createAdGroup, updateAdGroup, deleteAdGroup,
  listAds, getAd, createAd,
} from "./tools/ads.js";

// ─── Tool Registry ────────────────────────────────────────────────────────

type ToolDef = {
  name: string;
  description: string;
  schema: z.ZodObject<z.ZodRawShape>;
  handler: (client: ReturnType<typeof createWhopClient>, input: unknown) => Promise<unknown>;
};

const tools: ToolDef[] = [
  // ── Memberships ──────────────────────────────────────────────────────
  {
    name: "whop_list_memberships",
    description:
      "List memberships with optional filters by status, product, plan, or user. Returns paginated results.",
    schema: ListMembershipsSchema,
    handler: (c, i) => listMemberships(c, i as z.infer<typeof ListMembershipsSchema>),
  },
  {
    name: "whop_get_membership",
    description: "Get a single membership by ID with full details.",
    schema: GetMembershipSchema,
    handler: (c, i) => getMembership(c, i as z.infer<typeof GetMembershipSchema>),
  },
  {
    name: "whop_update_membership",
    description: "Update a membership's metadata.",
    schema: UpdateMembershipSchema,
    handler: (c, i) => updateMembership(c, i as z.infer<typeof UpdateMembershipSchema>),
  },
  {
    name: "whop_cancel_membership",
    description: "Cancel a membership immediately.",
    schema: CancelMembershipSchema,
    handler: (c, i) => cancelMembership(c, i as z.infer<typeof CancelMembershipSchema>),
  },
  {
    name: "whop_uncancel_membership",
    description: "Reverse a cancellation for a membership.",
    schema: UncancelMembershipSchema,
    handler: (c, i) => uncancelMembership(c, i as z.infer<typeof UncancelMembershipSchema>),
  },
  {
    name: "whop_pause_membership",
    description: "Pause a membership (stops billing, suspends access).",
    schema: PauseMembershipSchema,
    handler: (c, i) => pauseMembership(c, i as z.infer<typeof PauseMembershipSchema>),
  },
  {
    name: "whop_resume_membership",
    description: "Resume a paused membership.",
    schema: ResumeMembershipSchema,
    handler: (c, i) => resumeMembership(c, i as z.infer<typeof ResumeMembershipSchema>),
  },
  {
    name: "whop_add_free_days",
    description: "Add free days to a membership (extends the billing period).",
    schema: AddFreeDaysSchema,
    handler: (c, i) => addFreeDays(c, i as z.infer<typeof AddFreeDaysSchema>),
  },

  // ── Products ─────────────────────────────────────────────────────────
  {
    name: "whop_list_products",
    description: "List all products in your Whop company.",
    schema: ListProductsSchema,
    handler: (c, i) => listProducts(c, i as z.infer<typeof ListProductsSchema>),
  },
  {
    name: "whop_get_product",
    description: "Get a product by ID or route slug.",
    schema: GetProductSchema,
    handler: (c, i) => getProduct(c, i as z.infer<typeof GetProductSchema>),
  },
  {
    name: "whop_create_product",
    description: "Create a new product. Starts hidden by default.",
    schema: CreateProductSchema,
    handler: (c, i) => createProduct(c, i as z.infer<typeof CreateProductSchema>),
  },
  {
    name: "whop_update_product",
    description: "Update a product's name, description, headline, or visibility.",
    schema: UpdateProductSchema,
    handler: (c, i) => updateProduct(c, i as z.infer<typeof UpdateProductSchema>),
  },
  {
    name: "whop_delete_product",
    description: "Delete a product permanently.",
    schema: DeleteProductSchema,
    handler: (c, i) => deleteProduct(c, i as z.infer<typeof DeleteProductSchema>),
  },

  // ── Product Variants ──────────────────────────────────────────────────
  {
    name: "whop_list_product_variants",
    description: "List all variants for a product (e.g., colors, sizes).",
    schema: ListProductVariantsSchema,
    handler: (c, i) => listProductVariants(c, i as z.infer<typeof ListProductVariantsSchema>),
  },
  {
    name: "whop_get_product_variant",
    description: "Get details for a specific product variant.",
    schema: GetProductVariantSchema,
    handler: (c, i) => getProductVariant(c, i as z.infer<typeof GetProductVariantSchema>),
  },
  {
    name: "whop_create_product_variant",
    description: "Create a new variant for a product (e.g., 'Blue - Small').",
    schema: CreateProductVariantSchema,
    handler: (c, i) => createProductVariant(c, i as z.infer<typeof CreateProductVariantSchema>),
  },
  {
    name: "whop_update_product_variant",
    description: "Update a product variant's name, value, or SKU.",
    schema: UpdateProductVariantSchema,
    handler: (c, i) => updateProductVariant(c, i as z.infer<typeof UpdateProductVariantSchema>),
  },
  {
    name: "whop_delete_product_variant",
    description: "Delete a product variant.",
    schema: DeleteProductVariantSchema,
    handler: (c, i) => deleteProductVariant(c, i as z.infer<typeof DeleteProductVariantSchema>),
  },

  // ── Product Pricing ──────────────────────────────────────────────────
  {
    name: "whop_get_product_price",
    description: "Get current pricing for a product.",
    schema: GetProductPriceSchema,
    handler: (c, i) => getProductPrice(c, i as z.infer<typeof GetProductPriceSchema>),
  },
  {
    name: "whop_update_product_price",
    description: "Update a product's price (in cents). Can set original_price to show discount.",
    schema: UpdateProductPriceSchema,
    handler: (c, i) => updateProductPrice(c, i as z.infer<typeof UpdateProductPriceSchema>),
  },
  {
    name: "whop_apply_product_discount",
    description: "Apply a percentage or fixed discount to a product, with optional expiry.",
    schema: ApplyProductDiscountSchema,
    handler: (c, i) => applyProductDiscount(c, i as z.infer<typeof ApplyProductDiscountSchema>),
  },
  {
    name: "whop_manage_pricing_tiers",
    description: "Create quantity-based pricing tiers (e.g., bulk discounts).",
    schema: ManagePricingTiersSchema,
    handler: (c, i) => managePricingTiers(c, i as z.infer<typeof ManagePricingTiersSchema>),
  },

  // ── Product Inventory ────────────────────────────────────────────────
  {
    name: "whop_get_product_inventory",
    description: "Get inventory level for a product (or specific variant).",
    schema: GetProductInventorySchema,
    handler: (c, i) => getProductInventory(c, i as z.infer<typeof GetProductInventorySchema>),
  },
  {
    name: "whop_update_product_inventory",
    description: "Update inventory quantity for a product or variant.",
    schema: UpdateProductInventorySchema,
    handler: (c, i) => updateProductInventory(c, i as z.infer<typeof UpdateProductInventorySchema>),
  },
  {
    name: "whop_set_low_stock_warning",
    description: "Set a threshold below which the product is considered low stock.",
    schema: SetLowStockWarningSchema,
    handler: (c, i) => setLowStockWarning(c, i as z.infer<typeof SetLowStockWarningSchema>),
  },
  {
    name: "whop_handle_out_of_stock",
    description: "Define what happens when product is out of stock: hide, enable waitlist, or notify.",
    schema: HandleOutOfStockSchema,
    handler: (c, i) => handleOutOfStock(c, i as z.infer<typeof HandleOutOfStockSchema>),
  },

  // ── Plans ────────────────────────────────────────────────────────────
  {
    name: "whop_list_plans",
    description: "List pricing plans, optionally filtered by product.",
    schema: ListPlansSchema,
    handler: (c, i) => listPlans(c, i as z.infer<typeof ListPlansSchema>),
  },
  {
    name: "whop_get_plan",
    description: "Get a specific pricing plan by ID.",
    schema: GetPlanSchema,
    handler: (c, i) => getPlan(c, i as z.infer<typeof GetPlanSchema>),
  },
  {
    name: "whop_create_plan",
    description:
      "Create a pricing plan (one_time, renewal with billing_period, or trial). Price in cents.",
    schema: CreatePlanSchema,
    handler: (c, i) => createPlan(c, i as z.infer<typeof CreatePlanSchema>),
  },
  {
    name: "whop_update_plan",
    description: "Update a plan's price, visibility, or stock.",
    schema: UpdatePlanSchema,
    handler: (c, i) => updatePlan(c, i as z.infer<typeof UpdatePlanSchema>),
  },
  {
    name: "whop_delete_plan",
    description: "Delete a pricing plan.",
    schema: DeletePlanSchema,
    handler: (c, i) => deletePlan(c, i as z.infer<typeof DeletePlanSchema>),
  },

  // ── Payments ─────────────────────────────────────────────────────────
  {
    name: "whop_list_payments",
    description: "List payments with optional filters.",
    schema: ListPaymentsSchema,
    handler: (c, i) => listPayments(c, i as z.infer<typeof ListPaymentsSchema>),
  },
  {
    name: "whop_get_payment",
    description: "Get a payment by ID.",
    schema: GetPaymentSchema,
    handler: (c, i) => getPayment(c, i as z.infer<typeof GetPaymentSchema>),
  },
  {
    name: "whop_refund_payment",
    description: "Refund a payment (full or partial). Specify amount in cents for partial.",
    schema: RefundPaymentSchema,
    handler: (c, i) => refundPayment(c, i as z.infer<typeof RefundPaymentSchema>),
  },
  {
    name: "whop_retry_payment",
    description: "Retry a failed payment.",
    schema: RetryPaymentSchema,
    handler: (c, i) => retryPayment(c, i as z.infer<typeof RetryPaymentSchema>),
  },
  {
    name: "whop_void_payment",
    description: "Void an uncaptured payment.",
    schema: VoidPaymentSchema,
    handler: (c, i) => voidPayment(c, i as z.infer<typeof VoidPaymentSchema>),
  },

  // ── Orders ────────────────────────────────────────────────────────────
  {
    name: "whop_list_orders",
    description: "List orders with optional filters by status, customer, and sorting.",
    schema: ListOrdersSchema,
    handler: (c, i) => listOrders(c, i as z.infer<typeof ListOrdersSchema>),
  },
  {
    name: "whop_get_order",
    description: "Get a specific order by ID.",
    schema: GetOrderSchema,
    handler: (c, i) => getOrder(c, i as z.infer<typeof GetOrderSchema>),
  },
  {
    name: "whop_create_order",
    description: "Create a new order for a customer with items.",
    schema: CreateOrderSchema,
    handler: (c, i) => createOrder(c, i as z.infer<typeof CreateOrderSchema>),
  },
  {
    name: "whop_update_order_status",
    description: "Update order status (pending, processing, shipped, delivered, cancelled, refunded).",
    schema: UpdateOrderStatusSchema,
    handler: (c, i) => updateOrderStatus(c, i as z.infer<typeof UpdateOrderStatusSchema>),
  },
  {
    name: "whop_update_order_fulfillment",
    description: "Update order fulfillment with tracking info and estimated delivery.",
    schema: UpdateOrderFulfillmentSchema,
    handler: (c, i) => updateOrderFulfillment(c, i as z.infer<typeof UpdateOrderFulfillmentSchema>),
  },

  // ── Users ────────────────────────────────────────────────────────────
  {
    name: "whop_list_users",
    description: "List users in your company.",
    schema: ListUsersSchema,
    handler: (c, i) => listUsers(c, i as z.infer<typeof ListUsersSchema>),
  },
  {
    name: "whop_get_user",
    description: "Get a user by ID or username.",
    schema: GetUserSchema,
    handler: (c, i) => getUser(c, i as z.infer<typeof GetUserSchema>),
  },
  {
    name: "whop_check_user_access",
    description:
      "Check if a user has access to a resource. Returns has_access bool and access_level (no_access|admin|customer).",
    schema: CheckAccessSchema,
    handler: (c, i) => checkUserAccess(c, i as z.infer<typeof CheckAccessSchema>),
  },

  // ── Messaging ────────────────────────────────────────────────────────
  {
    name: "whop_list_messages",
    description: "List messages in a chat channel.",
    schema: ListMessagesSchema,
    handler: (c, i) => listMessages(c, i as z.infer<typeof ListMessagesSchema>),
  },
  {
    name: "whop_send_message",
    description: "Send a message to a chat channel. Supports Markdown.",
    schema: SendMessageSchema,
    handler: (c, i) => sendMessage(c, i as z.infer<typeof SendMessageSchema>),
  },
  {
    name: "whop_update_message",
    description: "Edit an existing message.",
    schema: UpdateMessageSchema,
    handler: (c, i) => updateMessage(c, i as z.infer<typeof UpdateMessageSchema>),
  },
  {
    name: "whop_delete_message",
    description: "Delete a message.",
    schema: DeleteMessageSchema,
    handler: (c, i) => deleteMessage(c, i as z.infer<typeof DeleteMessageSchema>),
  },
  {
    name: "whop_list_chat_channels",
    description: "List chat channels, optionally filtered by product.",
    schema: ListChatChannelsSchema,
    handler: (c, i) => listChatChannels(c, i as z.infer<typeof ListChatChannelsSchema>),
  },
  {
    name: "whop_get_chat_channel",
    description: "Get a chat channel by ID.",
    schema: GetChatChannelSchema,
    handler: (c, i) => getChatChannel(c, i as z.infer<typeof GetChatChannelSchema>),
  },
  {
    name: "whop_send_dm",
    description:
      "Send a direct message to a user. Creates DM channel automatically if needed.",
    schema: SendDmSchema,
    handler: (c, i) => sendDm(c, i as z.infer<typeof SendDmSchema>),
  },
  {
    name: "whop_send_notification",
    description:
      "Send a push notification to members. Target by company_id, experience_id, or specific user_ids.",
    schema: SendNotificationSchema,
    handler: (c, i) => sendNotification(c, i as z.infer<typeof SendNotificationSchema>),
  },

  // ── Webhooks ─────────────────────────────────────────────────────────
  {
    name: "whop_list_webhooks",
    description: "List all configured webhooks.",
    schema: ListWebhooksSchema,
    handler: (c, i) => listWebhooks(c, i as z.infer<typeof ListWebhooksSchema>),
  },
  {
    name: "whop_get_webhook",
    description: "Get a webhook by ID.",
    schema: GetWebhookSchema,
    handler: (c, i) => getWebhook(c, i as z.infer<typeof GetWebhookSchema>),
  },
  {
    name: "whop_create_webhook",
    description: `Create a webhook endpoint. Available events: ${WEBHOOK_EVENTS.slice(0, 5).join(", ")} ... and more.`,
    schema: CreateWebhookSchema,
    handler: (c, i) => createWebhook(c, i as z.infer<typeof CreateWebhookSchema>),
  },
  {
    name: "whop_update_webhook",
    description: "Update a webhook's URL, events, or active status.",
    schema: UpdateWebhookSchema,
    handler: (c, i) => updateWebhook(c, i as z.infer<typeof UpdateWebhookSchema>),
  },
  {
    name: "whop_delete_webhook",
    description: "Delete a webhook.",
    schema: DeleteWebhookSchema,
    handler: (c, i) => deleteWebhook(c, i as z.infer<typeof DeleteWebhookSchema>),
  },

  // ── Promo Codes ──────────────────────────────────────────────────────
  {
    name: "whop_list_promo_codes",
    description: "List all promo codes.",
    schema: ListPromoCodesSchema,
    handler: (c, i) => listPromoCodes(c, i as z.infer<typeof ListPromoCodesSchema>),
  },
  {
    name: "whop_get_promo_code",
    description: "Get a promo code by ID.",
    schema: GetPromoCodeSchema,
    handler: (c, i) => getPromoCode(c, i as z.infer<typeof GetPromoCodeSchema>),
  },
  {
    name: "whop_create_promo_code",
    description:
      "Create a discount promo code. discount_type: flat (cents off) or percent (% off).",
    schema: CreatePromoCodeSchema,
    handler: (c, i) => createPromoCode(c, i as z.infer<typeof CreatePromoCodeSchema>),
  },
  {
    name: "whop_delete_promo_code",
    description: "Delete a promo code.",
    schema: DeletePromoCodeSchema,
    handler: (c, i) => deletePromoCode(c, i as z.infer<typeof DeletePromoCodeSchema>),
  },

  // ── Stats ────────────────────────────────────────────────────────────
  {
    name: "whop_describe_stats",
    description: "List all available metrics for stats queries.",
    schema: DescribeStatsSchema,
    handler: (c) => describeStats(c),
  },
  {
    name: "whop_get_metric_stats",
    description: "Get time-series data for a metric over a date range.",
    schema: GetMetricStatsSchema,
    handler: (c, i) => getMetricStats(c, i as z.infer<typeof GetMetricStatsSchema>),
  },
  {
    name: "whop_get_raw_stats",
    description: "Get raw stat data points for a metric.",
    schema: GetRawStatsSchema,
    handler: (c, i) => getRawStats(c, i as z.infer<typeof GetRawStatsSchema>),
  },
  {
    name: "whop_query_sql_stats",
    description: "Run a SELECT SQL query against Whop stats data.",
    schema: QuerySqlStatsSchema,
    handler: (c, i) => querySqlStats(c, i as z.infer<typeof QuerySqlStatsSchema>),
  },

  // ── Forums ───────────────────────────────────────────────────────────
  {
    name: "whop_list_forums",
    description: "List forums, optionally filtered by product.",
    schema: ListForumsSchema,
    handler: (c, i) => listForums(c, i as z.infer<typeof ListForumsSchema>),
  },
  {
    name: "whop_list_forum_posts",
    description: "List forum posts, optionally filtered by forum.",
    schema: ListForumPostsSchema,
    handler: (c, i) => listForumPosts(c, i as z.infer<typeof ListForumPostsSchema>),
  },
  {
    name: "whop_get_forum_post",
    description: "Get a forum post by ID.",
    schema: GetForumPostSchema,
    handler: (c, i) => getForumPost(c, i as z.infer<typeof GetForumPostSchema>),
  },
  {
    name: "whop_create_forum_post",
    description: "Create a new forum post with Markdown content.",
    schema: CreateForumPostSchema,
    handler: (c, i) => createForumPost(c, i as z.infer<typeof CreateForumPostSchema>),
  },
  {
    name: "whop_update_forum_post",
    description: "Update a forum post's title or content.",
    schema: UpdateForumPostSchema,
    handler: (c, i) => updateForumPost(c, i as z.infer<typeof UpdateForumPostSchema>),
  },

  // ── Affiliates ───────────────────────────────────────────────────────
  {
    name: "whop_list_affiliates",
    description: "List affiliates, optionally filtered by status.",
    schema: ListAffiliatesSchema,
    handler: (c, i) => listAffiliates(c, i as z.infer<typeof ListAffiliatesSchema>),
  },
  {
    name: "whop_get_affiliate",
    description: "Get an affiliate by ID.",
    schema: GetAffiliateSchema,
    handler: (c, i) => getAffiliate(c, i as z.infer<typeof GetAffiliateSchema>),
  },
  {
    name: "whop_create_affiliate",
    description: "Make a user an affiliate with a given commission percentage.",
    schema: CreateAffiliateSchema,
    handler: (c, i) => createAffiliate(c, i as z.infer<typeof CreateAffiliateSchema>),
  },
  {
    name: "whop_archive_affiliate",
    description: "Archive (deactivate) an affiliate.",
    schema: ArchiveAffiliateSchema,
    handler: (c, i) => archiveAffiliate(c, i as z.infer<typeof ArchiveAffiliateSchema>),
  },
  {
    name: "whop_unarchive_affiliate",
    description: "Restore an archived affiliate.",
    schema: UnarchiveAffiliateSchema,
    handler: (c, i) => unarchiveAffiliate(c, i as z.infer<typeof UnarchiveAffiliateSchema>),
  },

  // ── Companies ────────────────────────────────────────────────────────
  {
    name: "whop_get_my_company",
    description: "Get your own company (the one associated with this API key). Use this first to get your company_id.",
    schema: GetMyCompanySchema,
    handler: (c, i) => getMyCompany(c, i as z.infer<typeof GetMyCompanySchema>),
  },
  {
    name: "whop_list_companies",
    description: "List all companies you have access to.",
    schema: ListCompaniesSchema,
    handler: (c, i) => listCompanies(c, i as z.infer<typeof ListCompaniesSchema>),
  },
  {
    name: "whop_get_company",
    description: "Get a company by ID.",
    schema: GetCompanySchema,
    handler: (c, i) => getCompany(c, i as z.infer<typeof GetCompanySchema>),
  },
  {
    name: "whop_update_company",
    description: "Update your company's title, description, or image.",
    schema: UpdateCompanySchema,
    handler: (c, i) => updateCompany(c, i as z.infer<typeof UpdateCompanySchema>),
  },

  // ── Courses ──────────────────────────────────────────────────────────
  {
    name: "whop_list_courses",
    description: "List courses, optionally filtered by product.",
    schema: ListCoursesSchema,
    handler: (c, i) => listCourses(c, i as z.infer<typeof ListCoursesSchema>),
  },
  {
    name: "whop_get_course",
    description: "Get a course by ID.",
    schema: GetCourseSchema,
    handler: (c, i) => getCourse(c, i as z.infer<typeof GetCourseSchema>),
  },
  {
    name: "whop_create_course",
    description: "Create a new course for a product.",
    schema: CreateCourseSchema,
    handler: (c, i) => createCourse(c, i as z.infer<typeof CreateCourseSchema>),
  },
  {
    name: "whop_update_course",
    description: "Update a course's name, description, or image.",
    schema: UpdateCourseSchema,
    handler: (c, i) => updateCourse(c, i as z.infer<typeof UpdateCourseSchema>),
  },
  {
    name: "whop_delete_course",
    description: "Delete a course permanently.",
    schema: DeleteCourseSchema,
    handler: (c, i) => deleteCourse(c, i as z.infer<typeof DeleteCourseSchema>),
  },
  {
    name: "whop_list_course_chapters",
    description: "List chapters for a course.",
    schema: ListCourseChaptersSchema,
    handler: (c, i) => listCourseChapters(c, i as z.infer<typeof ListCourseChaptersSchema>),
  },
  {
    name: "whop_get_course_chapter",
    description: "Get a course chapter by ID.",
    schema: GetCourseChapterSchema,
    handler: (c, i) => getCourseChapter(c, i as z.infer<typeof GetCourseChapterSchema>),
  },
  {
    name: "whop_create_course_chapter",
    description: "Create a new chapter in a course.",
    schema: CreateCourseChapterSchema,
    handler: (c, i) => createCourseChapter(c, i as z.infer<typeof CreateCourseChapterSchema>),
  },
  {
    name: "whop_update_course_chapter",
    description: "Update a course chapter's name or order.",
    schema: UpdateCourseChapterSchema,
    handler: (c, i) => updateCourseChapter(c, i as z.infer<typeof UpdateCourseChapterSchema>),
  },
  {
    name: "whop_delete_course_chapter",
    description: "Delete a course chapter.",
    schema: DeleteCourseChapterSchema,
    handler: (c, i) => deleteCourseChapter(c, i as z.infer<typeof DeleteCourseChapterSchema>),
  },
  {
    name: "whop_list_course_lessons",
    description: "List lessons, optionally filtered by course or chapter.",
    schema: ListCourseLessonsSchema,
    handler: (c, i) => listCourseLessons(c, i as z.infer<typeof ListCourseLessonsSchema>),
  },
  {
    name: "whop_get_course_lesson",
    description: "Get a course lesson by ID.",
    schema: GetCourseLessonSchema,
    handler: (c, i) => getCourseLesson(c, i as z.infer<typeof GetCourseLessonSchema>),
  },
  {
    name: "whop_create_course_lesson",
    description: "Create a lesson inside a course chapter. Supports Markdown content and video URLs.",
    schema: CreateCourseLessonSchema,
    handler: (c, i) => createCourseLesson(c, i as z.infer<typeof CreateCourseLessonSchema>),
  },
  {
    name: "whop_update_course_lesson",
    description: "Update a course lesson's name, content, video, or order.",
    schema: UpdateCourseLessonSchema,
    handler: (c, i) => updateCourseLesson(c, i as z.infer<typeof UpdateCourseLessonSchema>),
  },
  {
    name: "whop_delete_course_lesson",
    description: "Delete a course lesson.",
    schema: DeleteCourseLessonSchema,
    handler: (c, i) => deleteCourseLesson(c, i as z.infer<typeof DeleteCourseLessonSchema>),
  },
  {
    name: "whop_list_course_students",
    description: "List students enrolled in a course.",
    schema: ListCourseStudentsSchema,
    handler: (c, i) => listCourseStudents(c, i as z.infer<typeof ListCourseStudentsSchema>),
  },

  // ── Experiences ──────────────────────────────────────────────────────
  {
    name: "whop_list_experiences",
    description: "List experiences (chat, forum, course, etc.) attached to products.",
    schema: ListExperiencesSchema,
    handler: (c, i) => listExperiences(c, i as z.infer<typeof ListExperiencesSchema>),
  },
  {
    name: "whop_get_experience",
    description: "Get an experience by ID.",
    schema: GetExperienceSchema,
    handler: (c, i) => getExperience(c, i as z.infer<typeof GetExperienceSchema>),
  },
  {
    name: "whop_create_experience",
    description: "Create a new experience for a product (e.g. chat, course, forum, video, link).",
    schema: CreateExperienceSchema,
    handler: (c, i) => createExperience(c, i as z.infer<typeof CreateExperienceSchema>),
  },
  {
    name: "whop_update_experience",
    description: "Update an experience's name or config.",
    schema: UpdateExperienceSchema,
    handler: (c, i) => updateExperience(c, i as z.infer<typeof UpdateExperienceSchema>),
  },
  {
    name: "whop_delete_experience",
    description: "Delete an experience from a product.",
    schema: DeleteExperienceSchema,
    handler: (c, i) => deleteExperience(c, i as z.infer<typeof DeleteExperienceSchema>),
  },

  // ── Invoices ─────────────────────────────────────────────────────────
  {
    name: "whop_list_invoices",
    description: "List invoices, optionally filtered by membership, user, or status.",
    schema: ListInvoicesSchema,
    handler: (c, i) => listInvoices(c, i as z.infer<typeof ListInvoicesSchema>),
  },
  {
    name: "whop_get_invoice",
    description: "Get an invoice by ID.",
    schema: GetInvoiceSchema,
    handler: (c, i) => getInvoice(c, i as z.infer<typeof GetInvoiceSchema>),
  },
  {
    name: "whop_pay_invoice",
    description: "Pay a pending invoice.",
    schema: PayInvoiceSchema,
    handler: (c, i) => payInvoice(c, i as z.infer<typeof PayInvoiceSchema>),
  },
  {
    name: "whop_void_invoice",
    description: "Void an invoice.",
    schema: VoidInvoiceSchema,
    handler: (c, i) => voidInvoice(c, i as z.infer<typeof VoidInvoiceSchema>),
  },

  // ── Reviews ──────────────────────────────────────────────────────────
  {
    name: "whop_list_reviews",
    description: "List product reviews, optionally filtered by product, user, or rating.",
    schema: ListReviewsSchema,
    handler: (c, i) => listReviews(c, i as z.infer<typeof ListReviewsSchema>),
  },
  {
    name: "whop_get_review",
    description: "Get a review by ID.",
    schema: GetReviewSchema,
    handler: (c, i) => getReview(c, i as z.infer<typeof GetReviewSchema>),
  },
  {
    name: "whop_create_review",
    description: "Create a product review with a 1-5 star rating.",
    schema: CreateReviewSchema,
    handler: (c, i) => createReview(c, i as z.infer<typeof CreateReviewSchema>),
  },
  {
    name: "whop_update_review",
    description: "Update a review's rating or content.",
    schema: UpdateReviewSchema,
    handler: (c, i) => updateReview(c, i as z.infer<typeof UpdateReviewSchema>),
  },
  {
    name: "whop_delete_review",
    description: "Delete a review.",
    schema: DeleteReviewSchema,
    handler: (c, i) => deleteReview(c, i as z.infer<typeof DeleteReviewSchema>),
  },

  // ── Disputes ─────────────────────────────────────────────────────────
  {
    name: "whop_list_disputes",
    description: "List payment disputes, optionally filtered by payment or status.",
    schema: ListDisputesSchema,
    handler: (c, i) => listDisputes(c, i as z.infer<typeof ListDisputesSchema>),
  },
  {
    name: "whop_get_dispute",
    description: "Get a dispute by ID.",
    schema: GetDisputeSchema,
    handler: (c, i) => getDispute(c, i as z.infer<typeof GetDisputeSchema>),
  },
  {
    name: "whop_list_dispute_alerts",
    description: "List dispute alerts (early fraud warnings).",
    schema: ListDisputeAlertsSchema,
    handler: (c, i) => listDisputeAlerts(c, i as z.infer<typeof ListDisputeAlertsSchema>),
  },
  {
    name: "whop_get_dispute_alert",
    description: "Get a dispute alert by ID.",
    schema: GetDisputeAlertSchema,
    handler: (c, i) => getDisputeAlert(c, i as z.infer<typeof GetDisputeAlertSchema>),
  },

  // ── Entries (Waitlist) ────────────────────────────────────────────────
  {
    name: "whop_list_entries",
    description: "List waitlist entries, optionally filtered by product, plan, or status.",
    schema: ListEntriesSchema,
    handler: (c, i) => listEntries(c, i as z.infer<typeof ListEntriesSchema>),
  },
  {
    name: "whop_get_entry",
    description: "Get a waitlist entry by ID.",
    schema: GetEntrySchema,
    handler: (c, i) => getEntry(c, i as z.infer<typeof GetEntrySchema>),
  },
  {
    name: "whop_approve_entry",
    description: "Approve a pending waitlist entry, granting the user access.",
    schema: ApproveEntrySchema,
    handler: (c, i) => approveEntry(c, i as z.infer<typeof ApproveEntrySchema>),
  },
  {
    name: "whop_deny_entry",
    description: "Deny a waitlist entry.",
    schema: DenyEntrySchema,
    handler: (c, i) => denyEntry(c, i as z.infer<typeof DenyEntrySchema>),
  },

  // ── Transfers ────────────────────────────────────────────────────────
  {
    name: "whop_list_transfers",
    description: "List fund/token transfers.",
    schema: ListTransfersSchema,
    handler: (c, i) => listTransfers(c, i as z.infer<typeof ListTransfersSchema>),
  },
  {
    name: "whop_get_transfer",
    description: "Get a transfer by ID.",
    schema: GetTransferSchema,
    handler: (c, i) => getTransfer(c, i as z.infer<typeof GetTransferSchema>),
  },
  {
    name: "whop_create_transfer",
    description: "Transfer funds to a user. Amount in cents.",
    schema: CreateTransferSchema,
    handler: (c, i) => createTransfer(c, i as z.infer<typeof CreateTransferSchema>),
  },

  // ── Leads ────────────────────────────────────────────────────────────
  {
    name: "whop_list_leads",
    description: "List captured leads for your company.",
    schema: ListLeadsSchema,
    handler: (c, i) => listLeads(c, i as z.infer<typeof ListLeadsSchema>),
  },
  {
    name: "whop_create_lead",
    description: "Record a new lead for a company (email capture, landing page signups).",
    schema: CreateLeadSchema,
    handler: (c, i) => createLead(c, i as z.infer<typeof CreateLeadSchema>),
  },

  // ── Ads ──────────────────────────────────────────────────────────────
  {
    name: "whop_list_ad_campaigns",
    description: "List advertising campaigns on Whop.",
    schema: ListAdCampaignsSchema,
    handler: (c, i) => listAdCampaigns(c, i as z.infer<typeof ListAdCampaignsSchema>),
  },
  {
    name: "whop_get_ad_campaign",
    description: "Get an ad campaign by ID.",
    schema: GetAdCampaignSchema,
    handler: (c, i) => getAdCampaign(c, i as z.infer<typeof GetAdCampaignSchema>),
  },
  {
    name: "whop_create_ad_campaign",
    description: "Create a new advertising campaign.",
    schema: CreateAdCampaignSchema,
    handler: (c, i) => createAdCampaign(c, i as z.infer<typeof CreateAdCampaignSchema>),
  },
  {
    name: "whop_update_ad_campaign",
    description: "Update an ad campaign's name or budget.",
    schema: UpdateAdCampaignSchema,
    handler: (c, i) => updateAdCampaign(c, i as z.infer<typeof UpdateAdCampaignSchema>),
  },
  {
    name: "whop_pause_ad_campaign",
    description: "Pause an active ad campaign.",
    schema: PauseAdCampaignSchema,
    handler: (c, i) => pauseAdCampaign(c, i as z.infer<typeof PauseAdCampaignSchema>),
  },
  {
    name: "whop_unpause_ad_campaign",
    description: "Resume a paused ad campaign.",
    schema: UnpauseAdCampaignSchema,
    handler: (c, i) => unpauseAdCampaign(c, i as z.infer<typeof UnpauseAdCampaignSchema>),
  },
  {
    name: "whop_list_ad_groups",
    description: "List ad groups, optionally filtered by campaign.",
    schema: ListAdGroupsSchema,
    handler: (c, i) => listAdGroups(c, i as z.infer<typeof ListAdGroupsSchema>),
  },
  {
    name: "whop_get_ad_group",
    description: "Get an ad group by ID.",
    schema: GetAdGroupSchema,
    handler: (c, i) => getAdGroup(c, i as z.infer<typeof GetAdGroupSchema>),
  },
  {
    name: "whop_create_ad_group",
    description: "Create an ad group within a campaign.",
    schema: CreateAdGroupSchema,
    handler: (c, i) => createAdGroup(c, i as z.infer<typeof CreateAdGroupSchema>),
  },
  {
    name: "whop_update_ad_group",
    description: "Update an ad group's name or targeting config.",
    schema: UpdateAdGroupSchema,
    handler: (c, i) => updateAdGroup(c, i as z.infer<typeof UpdateAdGroupSchema>),
  },
  {
    name: "whop_delete_ad_group",
    description: "Delete an ad group.",
    schema: DeleteAdGroupSchema,
    handler: (c, i) => deleteAdGroup(c, i as z.infer<typeof DeleteAdGroupSchema>),
  },
  {
    name: "whop_list_ads",
    description: "List ads, optionally filtered by ad group or campaign.",
    schema: ListAdsSchema,
    handler: (c, i) => listAds(c, i as z.infer<typeof ListAdsSchema>),
  },
  {
    name: "whop_get_ad",
    description: "Get an ad by ID.",
    schema: GetAdSchema,
    handler: (c, i) => getAd(c, i as z.infer<typeof GetAdSchema>),
  },
  {
    name: "whop_create_ad",
    description: "Create an ad within an ad group (headline, body, image, destination URL).",
    schema: CreateAdSchema,
    handler: (c, i) => createAd(c, i as z.infer<typeof CreateAdSchema>),
  },
];

// ─── MCP Tool Definitions ─────────────────────────────────────────────────

function zodToJsonSchema(schema: z.ZodObject<z.ZodRawShape>): Record<string, unknown> {
  const shape = schema.shape;
  const properties: Record<string, unknown> = {};
  const required: string[] = [];

  for (const [key, field] of Object.entries(shape)) {
    const prop = zodFieldToJsonSchema(field as z.ZodTypeAny);
    properties[key] = prop;
    // Check if required (not optional, not has default)
    if (!(field instanceof z.ZodOptional) && !(field instanceof z.ZodDefault)) {
      required.push(key);
    }
  }

  return {
    type: "object",
    properties,
    required: required.length > 0 ? required : undefined,
  };
}

function zodFieldToJsonSchema(field: z.ZodTypeAny): Record<string, unknown> {
  if (field instanceof z.ZodOptional) {
    return zodFieldToJsonSchema(field.unwrap());
  }
  if (field instanceof z.ZodDefault) {
    const inner = zodFieldToJsonSchema(field._def.innerType);
    return { ...inner, default: field._def.defaultValue() };
  }
  if (field instanceof z.ZodString) {
    const schema: Record<string, unknown> = { type: "string" };
    if (field.description) schema.description = field.description;
    return schema;
  }
  if (field instanceof z.ZodNumber) {
    const schema: Record<string, unknown> = { type: "number" };
    if (field.description) schema.description = field.description;
    return schema;
  }
  if (field instanceof z.ZodBoolean) {
    const schema: Record<string, unknown> = { type: "boolean" };
    if (field.description) schema.description = field.description;
    return schema;
  }
  if (field instanceof z.ZodEnum) {
    const schema: Record<string, unknown> = { type: "string", enum: field.options };
    if (field.description) schema.description = field.description;
    return schema;
  }
  if (field instanceof z.ZodArray) {
    return {
      type: "array",
      items: zodFieldToJsonSchema(field.element),
      ...(field.description ? { description: field.description } : {}),
    };
  }
  if (field instanceof z.ZodRecord) {
    return {
      type: "object",
      additionalProperties: zodFieldToJsonSchema(field._def.valueType as z.ZodTypeAny),
      ...(field.description ? { description: field.description } : {}),
    };
  }
  return { type: "string" };
}

// ─── Error Formatting ─────────────────────────────────────────────────────

function formatError(err: unknown): string {
  if (err instanceof WhopAuthError) {
    return `❌ Auth Error: ${err.message}\n\nFix: Set WHOP_API_KEY environment variable with a valid API key from your Whop Developer Dashboard.`;
  }
  if (err instanceof WhopForbiddenError) {
    return `❌ Permission Denied: ${err.message}${err.requiredPermission ? `\n\nRequired permission: ${err.requiredPermission}` : ""}\n\nFix: Regenerate your API key with the required permissions in the Whop Developer Dashboard.`;
  }
  if (err instanceof WhopNotFoundError) {
    return `❌ Not Found: ${err.message}`;
  }
  if (err instanceof WhopValidationError) {
    const errDetails = err.errors
      ? `\n\nValidation errors:\n${JSON.stringify(err.errors, null, 2)}`
      : "";
    return `❌ Validation Error: ${err.message}${errDetails}`;
  }
  if (err instanceof WhopRateLimitError) {
    return `❌ Rate Limited by Whop API${err.retryAfterSeconds ? `. Retry after ${err.retryAfterSeconds} seconds.` : "."}`;
  }
  if (err instanceof WhopNetworkError) {
    return `❌ Network Error: ${err.message}\n\nCheck your internet connection and try again.`;
  }
  if (err instanceof WhopError) {
    return `❌ Whop API Error [${err.code}] HTTP ${err.statusCode ?? "?"}: ${err.message}`;
  }
  if (err instanceof ZodError) {
    const issues = err.errors
      .map((e) => `  - ${e.path.join(".")}: ${e.message}`)
      .join("\n");
    return `❌ Invalid input:\n${issues}`;
  }
  if (err instanceof Error) {
    return `❌ Error: ${err.message}`;
  }
  return `❌ Unknown error: ${String(err)}`;
}

// ─── Server Bootstrap ─────────────────────────────────────────────────────

async function main() {
  const client = createWhopClient();

  const server = new Server(
    { name: "whop-mcp", version: "1.0.0" },
    { capabilities: { tools: {} } }
  );

  // List tools
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: tools.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: zodToJsonSchema(t.schema),
    })),
  }));

  // Call tool
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    const tool = tools.find((t) => t.name === name);
    if (!tool) {
      return {
        content: [{ type: "text", text: `Unknown tool: ${name}` }],
        isError: true,
      };
    }

    try {
      // Validate input
      const parsed = tool.schema.parse(args ?? {});

      // Execute
      const result = await tool.handler(client, parsed);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: formatError(err) }],
        isError: true,
      };
    }
  });

  // Set up HTTP server for health checks
  const serverStartTime = Date.now();
  const httpPort = process.env.HTTP_PORT ? parseInt(process.env.HTTP_PORT) : 3000;

  const httpServer = createServer(async (req, res) => {
    if (req.url === "/api/health" && req.method === "GET") {
      try {
        const health = await getHealthStatus(client, serverStartTime);
        const statusCode = health.status === "healthy" ? 200 : health.status === "degraded" ? 503 : 503;
        res.writeHead(statusCode, { "Content-Type": "application/json" });
        res.end(JSON.stringify(health));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          status: "unhealthy",
          error: err instanceof Error ? err.message : "Unknown error"
        }));
      }
    } else {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Not found" }));
    }
  });

  httpServer.listen(httpPort, () => {
    process.stderr.write(`HTTP health server listening on port ${httpPort}\n`);
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);

  // Silence stderr startup noise in MCP context
  process.stderr.write(`Whop MCP server running (${tools.length} tools)\n`);
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
