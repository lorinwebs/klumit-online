-- Personal coupons issued from the business WhatsApp.
-- Written by whatsapp-bridge with the service role (no anon policies).

CREATE TABLE IF NOT EXISTS klumit_whatsapp_coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_key TEXT NOT NULL,
  customer_phone TEXT,
  chat_jid TEXT,
  customer_name TEXT,
  code TEXT,
  percentage NUMERIC,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  shopify_discount_id TEXT,
  decision TEXT NOT NULL,
  campaign_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_klumit_whatsapp_coupons_customer
  ON klumit_whatsapp_coupons (customer_key, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_klumit_whatsapp_coupons_code
  ON klumit_whatsapp_coupons (code);

CREATE INDEX IF NOT EXISTS idx_klumit_whatsapp_coupons_campaign
  ON klumit_whatsapp_coupons (campaign_id, decision);

ALTER TABLE klumit_whatsapp_coupons ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE klumit_whatsapp_coupons IS 'קופונים אישיים שהונפקו בשיחת הוואטסאפ העסקית. גישה רק דרך service role.';
