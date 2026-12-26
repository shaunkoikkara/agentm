const { Client } = require('pg');
require('dotenv').config();

async function migrate() {
  const c = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  await c.connect();
  console.log('Connected to database...');

  await c.query(`
    ALTER TABLE tenants
      ADD COLUMN IF NOT EXISTS shopify_shop_domain VARCHAR(255),
      ADD COLUMN IF NOT EXISTS shopify_webhook_secret VARCHAR(255),
      ADD COLUMN IF NOT EXISTS shopify_order_template VARCHAR(255) DEFAULT 'hello_world',
      ADD COLUMN IF NOT EXISTS shopify_shipped_template VARCHAR(255) DEFAULT 'order_shipped',
      ADD COLUMN IF NOT EXISTS shopify_template_lang VARCHAR(20) DEFAULT 'en_US'
  `);
  console.log('✅ Added Shopify columns to tenants');

  await c.query(`
    CREATE INDEX IF NOT EXISTS idx_tenants_shopify_domain
    ON tenants(LOWER(shopify_shop_domain))
  `);

  await c.query(`
    CREATE TABLE IF NOT EXISTS processed_shopify_webhooks (
      webhook_id VARCHAR(255) PRIMARY KEY,
      shop_domain VARCHAR(255),
      topic VARCHAR(100),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log('✅ Created processed_shopify_webhooks table');

  console.log('🎉 Shopify migration complete!');
  await c.end();
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
