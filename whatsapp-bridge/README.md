# Klumit WhatsApp bridge

Long-running Baileys process that links the store's WhatsApp and forwards customer chats to the manager. The Next.js site on Vercel calls `POST /notify`. External automations (Grok) call `POST /admin/notify`.

Deployed on **Railway** (`https://<bridge-domain>.up.railway.app`). The site uses `WHATSAPP_BRIDGE_URL` and `WHATSAPP_BRIDGE_KEY` (this service's `ADMIN_KEY`). Start with `npm start` (`node index.mjs`, Node 20+). `PORT` defaults to `3000`.

## Environment

Set these on the Railway service. Do not commit values.

| Variable | Required | Purpose |
| --- | --- | --- |
| `SUPABASE_URL` | yes | Message log |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Message log |
| `ADMIN_KEY` | yes | Bearer for `POST /notify`; `key` query for `/qr`, `/pair`, `/recent`. Also the bearer for `POST /admin/notify` when `ADMIN_API_TOKEN` is unset |
| `ADMIN_API_TOKEN` | no | Dedicated bearer for `POST /admin/notify`. When set, that route no longer accepts `ADMIN_KEY` |
| `FORWARD_TO` | no | Manager phone (digits, country code). Omitted `to` on `/admin/notify` sends here, via the learned JID / LID fallback |
| `PAIRING_PHONE` | no | Business number used for the 8-digit pairing code |
| `AUTH_DIR` | no | Baileys auth files (default `./auth`) |
| `PORT` | no | HTTP port (default `3000`) |
| `SHOPIFY_ADMIN_API_TOKEN` | for coupons | Same Admin token the site already uses on Vercel. Needs `read_discounts` and `write_discounts` |
| `NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN` | for coupons | Same store domain the site already uses (`your-store` or `your-store.myshopify.com`) |
| `COUPON_CAMPAIGN_MAX_ISSUED` | no | Cap on personal coupons for one campaign. Unset = unlimited. `10` = first 10 |
| `COUPON_CAMPAIGN_ID` | no | Counter id for that cap (default `default`). Change it to start a fresh count |
| `SHOPIFY_ADMIN_API_VERSION` | no | Admin API version for coupons (default `2026-10`) |
| `FASHIONAI_WEBHOOK_URL` | for FashionAI | Absolute URL the bridge POSTs when Mor sends a fashion command. Both this and the secret must be set |
| `FASHIONAI_WEBHOOK_SECRET` | for FashionAI | Bearer token for that POST. Never written to logs |

The process exits on startup if `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, or `ADMIN_KEY` is missing. `POST /admin/notify` itself returns **503** if the bearer it would check is empty, and **401** if the header does not match. Comparison is constant-time.

## `POST /admin/notify`

Sends a WhatsApp text. Body:

```json
{ "message": "קופון אושר", "to": "optional phone or JID" }
```

`message` is required (non-empty string, trimmed, max 4000 characters). `to` is optional:

- omitted, blank, or the manager's own phone / learned JID → `FORWARD_TO` using the same LID / learned-manager fallback as customer forwards
- any other phone → that number, with the same LID-then-phone fallback, without recording it as the manager
- a `@lid` or `@g.us` JID → that JID directly

WhatsApp disconnected → **503** `{ "ok": false, "reason": "whatsapp_not_connected" }`. Success → `{ "ok": true, "to": "<jid that accepted the send>" }`.

```bash
curl -sS -X POST "$WHATSAPP_BRIDGE_URL/admin/notify" \
  -H "Authorization: Bearer ${ADMIN_API_TOKEN:-$ADMIN_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"message":"קופון אושר"}'
```

Explicit recipient (phone digits, or a JID such as `...@s.whatsapp.net` / `...@lid`):

```bash
curl -sS -X POST "$WHATSAPP_BRIDGE_URL/admin/notify" \
  -H "Authorization: Bearer ${ADMIN_API_TOKEN:-$ADMIN_KEY}" \
  -H "Content-Type: application/json" \
  -d "{\"message\":\"הסטורי פורסם\",\"to\":\"$FORWARD_TO\"}"
```

## Personal coupons

A customer gets a code only after they ask for a discount, coupon, promo, or a better price (Hebrew or English). Other messages, including product questions, are only forwarded.

The code looks like `לורין-קלומית-30`: the contact's first name, then `קלומית`, then the percent. It is 30% off, starts at the WhatsApp message, ends exactly 7 days later, and can be used once. It does not combine with other discounts. If a site-wide automatic discount is active and set to stack, the percent is lowered so the total cannot pass 30% (a 20% stacking sale becomes a 10% code). If that sale does not stack, the code stays 30% and replaces it instead of adding to it.

The customer reply is from צוות קלומית, says `תקף לשבוע`, and includes the exact expiry. It never uses the word בוט. Mor's WhatsApp gets a separate note that starts with `גרוק בוט:`. When `COUPON_CAMPAIGN_MAX_ISSUED` is set, that note includes the running count (`3/10`). After the cap, new customers get a short polite reply and no code. The same customer asking again within 7 days is reminded of the code they already have.

Issued codes are stored in Supabase table `klumit_whatsapp_coupons` (migration `supabase/migrations/create_klumit_whatsapp_coupons.sql`). Apply that migration before relying on the 7-day reminder across restarts.

## FashionAI webhook

When Mor sends a message whose text starts with `פאשן`, `fashion`, or `dmi`, the bridge POSTs it to FashionAI after the row is saved in `klumit_whatsapp_messages`. Matching ignores leading whitespace. `fashion` and `dmi` are case-insensitive.

The POST runs only when both `FASHIONAI_WEBHOOK_URL` and `FASHIONAI_WEBHOOK_SECRET` are set. If either is missing, FashionAI is skipped and the rest of the bridge behaves as before.

These messages are never sent to FashionAI:

- Messages that start with `תגיב` (those still reply to the customer).
- Messages from customers or anyone other than Mor, even if the text starts with those words.
- Echoes from the linked business account (`from_me = true`).

Mor is recognized with the same rules as manager commands: sender phone is `FORWARD_TO` (default `972542600177`), the chat or sender JID is his LID `190065372352624@lid` (a device suffix such as `:4` still matches) or another manager JID learned in `auth/manager-jids.json`, or the message quotes a message this bridge forwarded to him.

The request times out after 10 seconds. Failures are logged without the secret and do not crash the process or block saving the message or handling `תגיב`. `messageId` is the WhatsApp message id.

- Method: `POST`
- `Content-Type: application/json`
- `Authorization: Bearer ${FASHIONAI_WEBHOOK_SECRET}`

```json
{
  "event": "mor_whatsapp_command",
  "messageId": "wamid.example",
  "chatJid": "190065372352624@lid",
  "senderPhone": "972542600177",
  "senderName": "Mor",
  "body": "פאשן ...",
  "timestamp": "2026-12-12T08:00:00.000Z"
}
```

`senderPhone` and `senderName` are JSON `null` when WhatsApp does not provide them. `body` is the message text as received (captions included). `timestamp` is the WhatsApp message time in ISO-8601.

## Other routes

- `POST /notify` — site notifications. Bearer `ADMIN_KEY`, body `{ "text": "..." }`, always to the manager.
- `GET /qr?key=ADMIN_KEY` — pairing page.
- `GET /pair?key=ADMIN_KEY` — refresh the 8-digit pairing code.
- `GET /recent?key=ADMIN_KEY` — latest logged rows.
- `GET /` — health JSON (`status`, no message bodies).
