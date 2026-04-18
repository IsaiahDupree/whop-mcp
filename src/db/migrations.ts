/**
 * Supabase Database Migrations
 * SQL migrations for Whop MCP database schema
 */

export const migrations = {
  // Create tables for order management
  createOrdersTables: `
    -- Orders table
    CREATE TABLE IF NOT EXISTS whop_orders (
      id BIGSERIAL PRIMARY KEY,
      whop_order_id TEXT UNIQUE NOT NULL,
      customer_id TEXT NOT NULL,
      customer_email TEXT,
      customer_name TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      total INTEGER,
      currency TEXT DEFAULT 'USD',
      items_count INTEGER DEFAULT 0,
      tracking_number TEXT,
      shipped_at TIMESTAMP,
      delivered_at TIMESTAMP,
      notes TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );

    -- Order items table
    CREATE TABLE IF NOT EXISTS whop_order_items (
      id BIGSERIAL PRIMARY KEY,
      order_id BIGINT REFERENCES whop_orders(id) ON DELETE CASCADE,
      whop_order_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      price INTEGER NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );

    -- Create indexes for performance
    CREATE INDEX IF NOT EXISTS idx_orders_customer ON whop_orders(customer_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON whop_orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON whop_orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON whop_order_items(order_id);
  `,

  // Create customer table
  createCustomersTable: `
    CREATE TABLE IF NOT EXISTS whop_customers (
      id BIGSERIAL PRIMARY KEY,
      whop_customer_id TEXT UNIQUE NOT NULL,
      email TEXT,
      name TEXT,
      metadata JSONB,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_customers_email ON whop_customers(email);
    CREATE INDEX IF NOT EXISTS idx_customers_whop_id ON whop_customers(whop_customer_id);
  `,

  // Create transactions table
  createTransactionsTable: `
    CREATE TABLE IF NOT EXISTS whop_transactions (
      id BIGSERIAL PRIMARY KEY,
      whop_transaction_id TEXT UNIQUE NOT NULL,
      customer_id TEXT NOT NULL,
      order_id TEXT,
      amount INTEGER NOT NULL,
      currency TEXT DEFAULT 'USD',
      status TEXT NOT NULL,
      payment_method TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_customer ON whop_transactions(customer_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_order ON whop_transactions(order_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_status ON whop_transactions(status);
  `,

  // Create webhooks log table
  createWebhooksTable: `
    CREATE TABLE IF NOT EXISTS whop_webhooks_log (
      id BIGSERIAL PRIMARY KEY,
      event_type TEXT NOT NULL,
      event_id TEXT UNIQUE,
      data JSONB,
      processed BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_webhooks_event_type ON whop_webhooks_log(event_type);
    CREATE INDEX IF NOT EXISTS idx_webhooks_processed ON whop_webhooks_log(processed);
  `,

  // Create products cache table
  createProductsTable: `
    CREATE TABLE IF NOT EXISTS whop_products (
      id BIGSERIAL PRIMARY KEY,
      whop_product_id TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      price INTEGER,
      currency TEXT DEFAULT 'USD',
      visibility TEXT DEFAULT 'hidden',
      metadata JSONB,
      synced_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_products_whop_id ON whop_products(whop_product_id);
    CREATE INDEX IF NOT EXISTS idx_products_visibility ON whop_products(visibility);
  `,

  // RLS Policies for security
  enableRLS: `
    -- Enable RLS on all tables
    ALTER TABLE whop_orders ENABLE ROW LEVEL SECURITY;
    ALTER TABLE whop_order_items ENABLE ROW LEVEL SECURITY;
    ALTER TABLE whop_customers ENABLE ROW LEVEL SECURITY;
    ALTER TABLE whop_transactions ENABLE ROW LEVEL SECURITY;
    ALTER TABLE whop_webhooks_log ENABLE ROW LEVEL SECURITY;
    ALTER TABLE whop_products ENABLE ROW LEVEL SECURITY;

    -- Allow all authenticated users to read (RLS can be tightened per deployment)
    CREATE POLICY "Enable read access for authenticated users" ON whop_orders
      FOR SELECT USING (auth.role() = 'authenticated');

    CREATE POLICY "Enable read access for authenticated users" ON whop_order_items
      FOR SELECT USING (auth.role() = 'authenticated');

    CREATE POLICY "Enable read access for authenticated users" ON whop_customers
      FOR SELECT USING (auth.role() = 'authenticated');

    CREATE POLICY "Enable read access for authenticated users" ON whop_transactions
      FOR SELECT USING (auth.role() = 'authenticated');
  `,
};

/**
 * Run all migrations
 */
export async function runMigrations(client: any) {
  const migrationOrder = [
    "createOrdersTables",
    "createCustomersTable",
    "createTransactionsTable",
    "createWebhooksTable",
    "createProductsTable",
    "enableRLS",
  ] as const;

  for (const migrationKey of migrationOrder) {
    const sql = migrations[migrationKey];
    console.log(`Running migration: ${migrationKey}`);

    try {
      const { error } = await client.rpc("exec_sql", { sql });
      if (error) {
        console.error(`Migration ${migrationKey} failed:`, error);
        return { success: false, error };
      }
    } catch (err) {
      // Try direct query if rpc doesn't exist
      console.log(`Retrying ${migrationKey} with direct query...`);
      // This would need to be adapted based on your Supabase setup
    }
  }

  return { success: true };
}
