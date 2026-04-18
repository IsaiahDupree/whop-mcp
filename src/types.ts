/**
 * Whop API Types
 * TypeScript interfaces for all Whop API resources
 */

// ─── Common ────────────────────────────────────────────────────────────────

export interface WhopTimestamps {
  created_at: number; // Unix timestamp
  updated_at?: number;
}

export interface WhopMoney {
  amount: number; // cents
  currency: string; // ISO 4217
}

// ─── User ──────────────────────────────────────────────────────────────────

export interface WhopUser extends WhopTimestamps {
  id: string;
  username: string;
  email?: string;
  name?: string;
  profile_pic_url?: string;
  social_accounts?: WhopSocialAccount[];
}

export interface WhopSocialAccount {
  service: string;
  username: string;
}

export interface WhopAccessCheck {
  has_access: boolean;
  access_level: "no_access" | "admin" | "customer";
  membership?: WhopMembership;
}

// ─── Company ───────────────────────────────────────────────────────────────

export interface WhopCompany extends WhopTimestamps {
  id: string;
  title: string;
  route: string;
  image_url?: string;
  description?: string;
}

// ─── Product ───────────────────────────────────────────────────────────────

export type WhopProductType =
  | "digital"
  | "physical"
  | "service"
  | "experience"
  | "nft";
export type WhopVisibility = "visible" | "hidden" | "archived";

export interface WhopProduct extends WhopTimestamps {
  id: string;
  name: string;
  slug: string;
  headline?: string;
  description?: string;
  image_url?: string;
  product_type: WhopProductType;
  visibility: WhopVisibility;
  company_id: string;
  experiences?: WhopExperience[];
}

// ─── Plan ──────────────────────────────────────────────────────────────────

export type WhopPlanType = "one_time" | "renewal" | "trial";
export type WhopReleaseMethod = "immediate" | "waitlist";
export type WhopBillingPeriod =
  | "daily"
  | "weekly"
  | "monthly"
  | "quarterly"
  | "yearly";

export interface WhopPlan extends WhopTimestamps {
  id: string;
  plan_type: WhopPlanType;
  release_method: WhopReleaseMethod;
  visibility: WhopVisibility;
  price: number;
  currency: string;
  billing_period?: WhopBillingPeriod;
  renewal_price?: number;
  trial_period_days?: number;
  stock?: number;
  product_id: string;
}

// ─── Membership ─────────────────────────────────────────────────────────────

export type WhopMembershipStatus =
  | "trialing"
  | "active"
  | "past_due"
  | "completed"
  | "canceled"
  | "expired"
  | "unresolved"
  | "drafted"
  | "canceling";

export interface WhopMembership extends WhopTimestamps {
  id: string;
  user_id: string;
  plan_id: string;
  product_id: string;
  status: WhopMembershipStatus;
  valid: boolean;
  quantity: number;
  start_time?: number;
  end_time?: number;
  cancel_at_period_end: boolean;
  renewal_period_start?: number;
  renewal_period_end?: number;
  metadata?: Record<string, string>;
  promo_code?: WhopPromoCode;
  checkout_data?: Record<string, unknown>;
}

// ─── Payment ───────────────────────────────────────────────────────────────

export type WhopPaymentStatus =
  | "pending"
  | "succeeded"
  | "failed"
  | "refunded"
  | "partially_refunded"
  | "voided";

export interface WhopPayment extends WhopTimestamps {
  id: string;
  amount: number;
  currency: string;
  status: WhopPaymentStatus;
  membership_id?: string;
  user_id: string;
  refunded_amount?: number;
  metadata?: Record<string, unknown>;
}

// ─── Invoice ───────────────────────────────────────────────────────────────

export type WhopInvoiceStatus =
  | "pending"
  | "paid"
  | "past_due"
  | "voided"
  | "draft";

export interface WhopInvoice extends WhopTimestamps {
  id: string;
  status: WhopInvoiceStatus;
  amount: number;
  currency: string;
  membership_id?: string;
  user_id: string;
  due_date?: number;
}

// ─── Promo Code ────────────────────────────────────────────────────────────

export type WhopPromoCodeType = "flat" | "percent";

export interface WhopPromoCode extends WhopTimestamps {
  id: string;
  code: string;
  discount_type: WhopPromoCodeType;
  discount_amount: number;
  usage_count: number;
  usage_limit?: number;
  expiration_date?: number;
  product_ids?: string[];
  plan_ids?: string[];
}

// ─── Message / Chat ────────────────────────────────────────────────────────

export interface WhopMessage extends WhopTimestamps {
  id: string;
  content: string;
  channel_id: string;
  user_id: string;
  attachments?: WhopAttachment[];
  reactions?: WhopReaction[];
}

export interface WhopAttachment {
  id: string;
  url: string;
  type: string;
  filename?: string;
}

export interface WhopReaction {
  emoji: string;
  count: number;
  user_ids: string[];
}

export interface WhopChatChannel extends WhopTimestamps {
  id: string;
  name?: string;
  type: string;
  product_id?: string;
  visibility?: string;
}

// ─── DM Channel ───────────────────────────────────────────────────────────

export interface WhopDmChannel extends WhopTimestamps {
  id: string;
  participant_ids: string[];
}

// ─── Forum ────────────────────────────────────────────────────────────────

export interface WhopForum extends WhopTimestamps {
  id: string;
  name: string;
  product_id: string;
}

export interface WhopForumPost extends WhopTimestamps {
  id: string;
  title: string;
  content: string;
  forum_id: string;
  user_id: string;
  upvote_count?: number;
  comment_count?: number;
  pinned?: boolean;
}

// ─── Course ───────────────────────────────────────────────────────────────

export interface WhopCourse extends WhopTimestamps {
  id: string;
  name: string;
  description?: string;
  product_id: string;
  image_url?: string;
}

export interface WhopCourseChapter extends WhopTimestamps {
  id: string;
  name: string;
  course_id: string;
  order: number;
}

export interface WhopCourseLesson extends WhopTimestamps {
  id: string;
  name: string;
  chapter_id: string;
  course_id: string;
  content?: string;
  video_url?: string;
  order: number;
  has_assessment?: boolean;
}

// ─── Experience ───────────────────────────────────────────────────────────

export interface WhopExperience extends WhopTimestamps {
  id: string;
  name: string;
  type: string;
  product_id: string;
  config?: Record<string, unknown>;
}

// ─── Affiliate ────────────────────────────────────────────────────────────

export interface WhopAffiliate extends WhopTimestamps {
  id: string;
  user_id: string;
  company_id: string;
  commission_percentage: number;
  total_earnings?: number;
  status: "active" | "archived";
}

// ─── Webhook ──────────────────────────────────────────────────────────────

export type WhopWebhookEvent =
  | "membership.activated"
  | "membership.deactivated"
  | "membership.cancel_at_period_end_changed"
  | "payment.created"
  | "payment.failed"
  | "payment.pending"
  | "payment.succeeded"
  | "invoice.created"
  | "invoice.paid"
  | "invoice.past_due"
  | "invoice.voided"
  | "refund.created"
  | "refund.updated"
  | "dispute.created"
  | "dispute.updated"
  | "disputealert.created"
  | "entry.approved"
  | "entry.created"
  | "entry.deleted"
  | "entry.denied"
  | "verification.succeeded"
  | "setupintent.canceled"
  | "setupintent.requires_action"
  | "setupintent.succeeded"
  | "payoutaccount.status_updated"
  | "payoutmethod.created"
  | "withdrawal.created"
  | "withdrawal.updated"
  | "courselessoninteraction.completed";

export interface WhopWebhook extends WhopTimestamps {
  id: string;
  url: string;
  events: WhopWebhookEvent[];
  active: boolean;
  signing_secret?: string;
}

// ─── Stats ────────────────────────────────────────────────────────────────

export interface WhopStatMetric {
  name: string;
  description?: string;
  type: string;
}

export interface WhopStatResult {
  metric: string;
  value: number;
  period?: string;
  breakdown?: Record<string, number>;
}

// ─── Review ───────────────────────────────────────────────────────────────

export interface WhopReview extends WhopTimestamps {
  id: string;
  user_id: string;
  product_id: string;
  rating: number;
  content?: string;
}

// ─── Notification ─────────────────────────────────────────────────────────

export interface WhopNotificationPayload {
  company_id?: string;
  experience_id?: string;
  user_ids?: string[];
  title: string;
  content: string;
  subtitle?: string;
  icon_user_id?: string;
  rest_path?: string;
}

// ─── Entry (waitlist) ─────────────────────────────────────────────────────

export type WhopEntryStatus = "pending" | "approved" | "denied";

export interface WhopEntry extends WhopTimestamps {
  id: string;
  user_id: string;
  product_id: string;
  plan_id?: string;
  status: WhopEntryStatus;
}

// ─── Dispute ──────────────────────────────────────────────────────────────

export interface WhopDispute extends WhopTimestamps {
  id: string;
  payment_id: string;
  status: string;
  reason: string;
  amount: number;
  currency: string;
  due_by?: number;
}

// ─── Transfer ─────────────────────────────────────────────────────────────

export interface WhopTransfer extends WhopTimestamps {
  id: string;
  amount: number;
  currency: string;
  from_user_id?: string;
  to_user_id?: string;
  status: string;
}

// ─── Lead ─────────────────────────────────────────────────────────────────

export interface WhopLead extends WhopTimestamps {
  id: string;
  company_id: string;
  email?: string;
  name?: string;
  source?: string;
  metadata?: Record<string, string>;
}

// ─── Ad Campaign ──────────────────────────────────────────────────────────

export interface WhopAdCampaign extends WhopTimestamps {
  id: string;
  name: string;
  company_id: string;
  status: "active" | "paused" | "completed" | "draft";
  budget?: number;
  objective?: string;
}

// ─── Ad Group ─────────────────────────────────────────────────────────────

export interface WhopAdGroup extends WhopTimestamps {
  id: string;
  campaign_id: string;
  name: string;
  status?: string;
  targeting?: Record<string, unknown>;
}

// ─── Ad ───────────────────────────────────────────────────────────────────

export interface WhopAd extends WhopTimestamps {
  id: string;
  ad_group_id: string;
  name: string;
  headline?: string;
  body?: string;
  image_url?: string;
  destination_url?: string;
  status?: string;
}

// ─── Dispute Alert ────────────────────────────────────────────────────────

export interface WhopDisputeAlert extends WhopTimestamps {
  id: string;
  payment_id: string;
  alert_type: string;
  status: string;
  amount: number;
  currency: string;
}

// ─── Order ────────────────────────────────────────────────────────────────

export type WhopOrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled" | "refunded";

export interface WhopOrderItem {
  id: string;
  product_id: string;
  name: string;
  quantity: number;
  price: WhopMoney;
  total: WhopMoney;
}

export interface WhopOrder extends WhopTimestamps {
  id: string;
  customer_id: string;
  customer_email?: string;
  customer_name?: string;
  items: WhopOrderItem[];
  status: WhopOrderStatus;
  subtotal: WhopMoney;
  tax?: WhopMoney;
  shipping?: WhopMoney;
  total: WhopMoney;
  tracking_number?: string;
  shipped_at?: number;
  delivered_at?: number;
  notes?: string;
}
