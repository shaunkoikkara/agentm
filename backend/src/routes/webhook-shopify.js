const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const pool = require('../config/database');
const whatsappService = require('../services/whatsapp');

const COUNTRY_CALLING_CODES = {
  IN: '91',
  US: '1',
  CA: '1',
  GB: '44',
  AE: '971',
  AU: '61',
  SG: '65',
  SA: '966',
  DE: '49',
  FR: '33'
};

function verifyShopifyHmac(rawBody, hmacHeader, secret) {
  if (!rawBody || !hmacHeader || !secret) return false;
  const computed = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('base64');

  const computedBuf = Buffer.from(computed, 'utf8');
  const headerBuf = Buffer.from(hmacHeader, 'utf8');
  if (computedBuf.length !== headerBuf.length) return false;
  return crypto.timingSafeEqual(computedBuf, headerBuf);
}

function normalizePhone(rawPhone, countryCode) {
  if (!rawPhone) return null;
  const trimmed = String(rawPhone).trim();
  const hasPlus = trimmed.startsWith('+');
  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;

  if (hasPlus) {
    return digits;
  }

  const callingCode = COUNTRY_CALLING_CODES[(countryCode || '').toUpperCase()];
  if (digits.startsWith('0')) {
    digits = digits.replace(/^0+/, '');
    return callingCode ? `${callingCode}${digits}` : digits;
  }

  // If 10-digit local number (e.g. India/US) and calling code is known, prepend it
  if (digits.length === 10 && callingCode) {
    return `${callingCode}${digits}`;
  }

  return digits;
}

function sanitizeParam(value, fallback = 'N/A') {
  if (value === undefined || value === null) return fallback;
  const cleaned = String(value).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  return cleaned || fallback;
}

function extractCustomerDetails(payload) {
  const shipping = payload.shipping_address || {};
  const billing = payload.billing_address || {};
  const customer = payload.customer || {};

  const rawPhone =
    shipping.phone ||
    customer.phone ||
    billing.phone ||
    payload.phone ||
    customer.default_address?.phone;

  const countryCode =
    shipping.country_code ||
    billing.country_code ||
    customer.default_address?.country_code ||
    'IN';

  const phone = normalizePhone(rawPhone, countryCode);

  const fullName =
    shipping.first_name ||
    customer.first_name ||
    billing.first_name ||
    shipping.name ||
    'Customer';

  return { phone, customerName: sanitizeParam(fullName, 'Customer') };
}

async function logOutboundNotification(tenantId, phone, customerName, summaryText, waMessageId) {
  try {
    let contactId;
    const contactRes = await pool.query(
      'SELECT id FROM contacts WHERE tenant_id = $1 AND whatsapp_number = $2',
      [tenantId, phone]
    );

    if (contactRes.rows.length > 0) {
      contactId = contactRes.rows[0].id;
    } else {
      const inserted = await pool.query(
        'INSERT INTO contacts (tenant_id, whatsapp_number, name) VALUES ($1, $2, $3) RETURNING id',
        [tenantId, phone, customerName]
      );
      contactId = inserted.rows[0].id;
    }

    let conversationId;
    const convRes = await pool.query(
      `SELECT id FROM conversations
       WHERE tenant_id = $1 AND contact_id = $2 AND status = 'active'
       ORDER BY last_message_at DESC LIMIT 1`,
      [tenantId, contactId]
    );

    if (convRes.rows.length > 0) {
      conversationId = convRes.rows[0].id;
      await pool.query(
        'UPDATE conversations SET last_message_at = CURRENT_TIMESTAMP, message_count = message_count + 1 WHERE id = $1',
        [conversationId]
      );
    } else {
      const newConv = await pool.query(
        'INSERT INTO conversations (tenant_id, contact_id, message_count) VALUES ($1, $2, 1) RETURNING id',
        [tenantId, contactId]
      );
      conversationId = newConv.rows[0].id;
    }

    await pool.query(
      `INSERT INTO messages (conversation_id, tenant_id, direction, content, message_type, whatsapp_message_id)
       VALUES ($1, $2, 'outbound', $3, 'template', $4)`,
      [conversationId, tenantId, summaryText, waMessageId || null]
    );
  } catch (err) {
    console.error('[Shopify] Failed to log outbound notification:', err.message);
  }
}

// POST / - Receive Shopify Webhook (orders/create, orders/fulfilled)
router.post('/', async (req, res) => {
  try {
    const topic = req.headers['x-shopify-topic'];
    const shopDomain = (req.headers['x-shopify-shop-domain'] || '').toLowerCase().trim();
    const hmacHeader = req.headers['x-shopify-hmac-sha256'];
    const webhookId = req.headers['x-shopify-webhook-id'];

    if (!shopDomain || !topic) {
      return res.status(400).json({ error: 'Missing Shopify webhook headers' });
    }

    const tenantRes = await pool.query(
      'SELECT * FROM tenants WHERE LOWER(shopify_shop_domain) = $1 AND is_active = true',
      [shopDomain]
    );

    if (tenantRes.rows.length === 0) {
      console.log(`⚠️ [Shopify] Unmapped store webhook from: ${shopDomain}`);
      return res.status(404).json({ error: 'Store not connected' });
    }

    const tenant = tenantRes.rows[0];

    if (!verifyShopifyHmac(req.rawBody, hmacHeader, tenant.shopify_webhook_secret)) {
      console.warn(`❌ [Shopify] Invalid HMAC signature for ${shopDomain}`);
      return res.status(401).json({ error: 'Invalid HMAC signature' });
    }

    // Acknowledge immediately within Shopify's 5-second window
    res.status(200).send('EVENT_RECEIVED');

    if (webhookId) {
      const dedup = await pool.query(
        `INSERT INTO processed_shopify_webhooks (webhook_id, shop_domain, topic)
         VALUES ($1, $2, $3)
         ON CONFLICT (webhook_id) DO NOTHING
         RETURNING webhook_id`,
        [webhookId, shopDomain, topic]
      );
      if (dedup.rows.length === 0) {
        console.log(`ℹ️ [Shopify] Duplicate webhook ${webhookId} skipped`);
        return;
      }
    }

    if (!tenant.whatsapp_phone_number_id) {
      console.warn(`⚠️ [Shopify] Tenant ${tenant.id} has no WhatsApp Phone Number ID configured`);
      return;
    }

    const payload = req.body || {};
    const { phone, customerName } = extractCustomerDetails(payload);

    if (!phone) {
      console.log(`⚠️ [Shopify] No customer phone found on ${topic} for ${shopDomain}`);
      return;
    }

    const orderNumber = sanitizeParam(payload.name || (payload.order_number ? `#${payload.order_number}` : ''), '#Order');
    const currency = payload.currency || '';
    const totalPrice = sanitizeParam(payload.total_price ? `${currency} ${payload.total_price}`.trim() : 'N/A');
    const storeName = sanitizeParam(tenant.business_name || shopDomain, 'our store');

    let templateName;
    let languageCode;
    let components = [];
    let summaryText;

    if (topic === 'orders/create') {
      templateName = tenant.shopify_order_template || 'hello_world';
      if (templateName === 'hello_world') {
        languageCode = 'en_US';
        summaryText = `[Shopify Order ${orderNumber}] Sent template: hello_world`;
      } else {
        languageCode = tenant.shopify_template_lang || 'en';
        components = [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: customerName },
              { type: 'text', text: orderNumber },
              { type: 'text', text: totalPrice },
              { type: 'text', text: storeName }
            ]
          }
        ];
        summaryText = `[Shopify Order ${orderNumber}] Confirmation sent to ${customerName} (${totalPrice})`;
      }
    } else if (topic === 'orders/fulfilled' || topic === 'fulfillments/create') {
      templateName = tenant.shopify_shipped_template || 'order_shipped';
      const trackingUrl = sanitizeParam(
        payload.fulfillments?.[0]?.tracking_url || payload.tracking_url || payload.order_status_url,
        'your order email'
      );

      if (templateName === 'hello_world') {
        languageCode = 'en_US';
        summaryText = `[Shopify Fulfilled ${orderNumber}] Sent template: hello_world`;
      } else {
        languageCode = tenant.shopify_template_lang || 'en';
        components = [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: customerName },
              { type: 'text', text: orderNumber },
              { type: 'text', text: trackingUrl }
            ]
          }
        ];
        summaryText = `[Shopify Fulfilled ${orderNumber}] Shipping update sent (${trackingUrl})`;
      }
    } else {
      console.log(`ℹ️ [Shopify] Ignoring unhandled topic: ${topic}`);
      return;
    }

    const waResponse = await whatsappService.sendTemplateMessage(
      tenant.whatsapp_phone_number_id,
      phone,
      templateName,
      languageCode,
      components,
      tenant.system_user_token
    );

    const waMessageId = waResponse?.messages?.[0]?.id;
    await logOutboundNotification(tenant.id, phone, customerName, summaryText, waMessageId);

    console.log(`✅ [Shopify] Sent ${templateName} (${topic}) to ${phone} for ${shopDomain}`);
  } catch (error) {
    console.error('[Shopify] Webhook error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
});

module.exports = router;
