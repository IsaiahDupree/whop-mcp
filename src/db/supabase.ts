/**
 * Supabase Integration Module
 * Handles database connections and migrations
 */

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "SUPABASE_URL and SUPABASE_KEY environment variables are required"
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Table schemas for Whop data persistence
 */

export const TABLES = {
  ORDERS: "whop_orders",
  ORDER_ITEMS: "whop_order_items",
  CUSTOMERS: "whop_customers",
  PRODUCTS: "whop_products",
  TRANSACTIONS: "whop_transactions",
  WEBHOOKS_LOG: "whop_webhooks_log",
} as const;

/**
 * Initialize database tables (migrations)
 */
export async function initializeDatabase() {
  try {
    // Check if tables exist, create if not
    const { error: ordersError } = await supabase
      .from(TABLES.ORDERS)
      .select("id")
      .limit(1);

    if (ordersError?.code === "PGRST116") {
      // Table doesn't exist, create it
      await supabase.rpc("create_whop_tables");
    }

    return { success: true };
  } catch (error) {
    console.error("Database initialization error:", error);
    return { success: false, error };
  }
}

/**
 * Store order in Supabase
 */
export async function storeOrder(orderData: {
  id: string;
  customer_id: string;
  customer_email?: string;
  customer_name?: string;
  status: string;
  total: number;
  currency: string;
  items: Array<{
    product_id: string;
    quantity: number;
    price: number;
  }>;
}) {
  const { data, error } = await supabase
    .from(TABLES.ORDERS)
    .insert([
      {
        whop_order_id: orderData.id,
        customer_id: orderData.customer_id,
        customer_email: orderData.customer_email,
        customer_name: orderData.customer_name,
        status: orderData.status,
        total: orderData.total,
        currency: orderData.currency,
        items_count: orderData.items.length,
        created_at: new Date().toISOString(),
      },
    ])
    .select();

  if (error) {
    console.error("Error storing order:", error);
    return { success: false, error };
  }

  // Store order items
  if (orderData.items.length > 0) {
    const items = orderData.items.map((item) => ({
      order_id: data?.[0]?.id,
      whop_order_id: orderData.id,
      product_id: item.product_id,
      quantity: item.quantity,
      price: item.price,
    }));

    await supabase.from(TABLES.ORDER_ITEMS).insert(items);
  }

  return { success: true, data };
}

/**
 * Retrieve order from Supabase
 */
export async function getOrder(whopOrderId: string) {
  const { data, error } = await supabase
    .from(TABLES.ORDERS)
    .select("*, items:whop_order_items(*)")
    .eq("whop_order_id", whopOrderId)
    .single();

  if (error) {
    console.error("Error retrieving order:", error);
    return { success: false, error };
  }

  return { success: true, data };
}

/**
 * Store transaction in Supabase
 */
export async function storeTransaction(transactionData: {
  id: string;
  customer_id: string;
  order_id?: string;
  amount: number;
  currency: string;
  status: string;
  payment_method?: string;
}) {
  const { data, error } = await supabase
    .from(TABLES.TRANSACTIONS)
    .insert([
      {
        whop_transaction_id: transactionData.id,
        customer_id: transactionData.customer_id,
        order_id: transactionData.order_id,
        amount: transactionData.amount,
        currency: transactionData.currency,
        status: transactionData.status,
        payment_method: transactionData.payment_method,
        created_at: new Date().toISOString(),
      },
    ])
    .select();

  if (error) {
    console.error("Error storing transaction:", error);
    return { success: false, error };
  }

  return { success: true, data };
}

/**
 * Log webhook event
 */
export async function logWebhookEvent(webhookData: {
  event_type: string;
  event_id: string;
  data: Record<string, unknown>;
  processed: boolean;
}) {
  const { data, error } = await supabase
    .from(TABLES.WEBHOOKS_LOG)
    .insert([
      {
        event_type: webhookData.event_type,
        event_id: webhookData.event_id,
        data: webhookData.data,
        processed: webhookData.processed,
        created_at: new Date().toISOString(),
      },
    ])
    .select();

  if (error) {
    console.error("Error logging webhook:", error);
    return { success: false, error };
  }

  return { success: true, data };
}

/**
 * Get customer record
 */
export async function getCustomer(customerId: string) {
  const { data, error } = await supabase
    .from(TABLES.CUSTOMERS)
    .select("*")
    .eq("whop_customer_id", customerId)
    .single();

  if (error && error.code !== "PGRST116") {
    console.error("Error retrieving customer:", error);
    return { success: false, error };
  }

  return { success: true, data: data || null };
}

/**
 * Upsert customer record
 */
export async function upsertCustomer(customerData: {
  whop_customer_id: string;
  email?: string;
  name?: string;
  metadata?: Record<string, unknown>;
}) {
  const { data, error } = await supabase
    .from(TABLES.CUSTOMERS)
    .upsert([
      {
        whop_customer_id: customerData.whop_customer_id,
        email: customerData.email,
        name: customerData.name,
        metadata: customerData.metadata,
        updated_at: new Date().toISOString(),
      },
    ])
    .select();

  if (error) {
    console.error("Error upserting customer:", error);
    return { success: false, error };
  }

  return { success: true, data };
}
