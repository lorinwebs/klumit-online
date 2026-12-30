# Klumit WhatsApp bridge

Long-running Baileys process that links the store's WhatsApp and forwards 1:1 customer chats to the manager. WhatsApp group messages, broadcasts, and newsletters are never forwarded to Mor. The Next.js site on Vercel calls `POST /notify`. External automations (Grok) call `POST /admin/notify`.

Deployed on **Railway** (`https://<bridge-domain>.up.railway.app`). The site uses `WHATSAPP_BRIDGE_URL` and `WHATSAPP_BRIDGE_KEY` (this service's `ADMIN_KEY`). Start with `npm start` (`node index.mjs`, Node 20+). `PORT` defaults to `3000`.

## Environment

Set these on the Railway service. Do not commit values.

| Variable | Required | Purpose |
| --- | --- | --- |
| `SUPABASE_URL` | yes | Message log |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Message log |
| `ADMIN_KEY` | yes | Bearer for `POST /notify`; `key` query for `/qr`, `/pair`, `/recent`. Also the bearer for `POST /admin/notify` and `POST /admin/reset-sessions` when `ADMIN_API_TOKEN` is unset |
| `ADMIN_API_TOKEN` | no | Dedicated bearer for `POST /admin/notify` and `POST /admin/reset-sessions`. When set, those routes no longer accept `ADMIN_KEY` |
| `FORWARD_TO` | no | Manager phone (digits, country code). Omitted `to` on `/admin/notify` sends here, via the learned JID / LID fallback |
| `STAFF_WEBHOOK_PHONES` | no | Comma-separated staff phones (digits, country code), for example `972505368461`. These senders can trigger the Klumit bot. They are not the manager: their JIDs stay in `auth/staff-jids.json`, never in `auth/manager-jids.json`. `FORWARD_TO` is ignored if it appears in this list |
| `PAIRING_PHONE` | no | Business number used for the 8-digit pairing code |
| `AUTH_DIR` | no | Baileys auth files (default `./auth`) |
| `PORT` | no | HTTP port (default `3000`) |
| `SHOPIFY_ADMIN_API_TOKEN` | for coupons | Same Admin token the site already uses on Vercel. Needs `read_discounts` and `write_discounts` |
| `NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN` | for coupons | Same store domain the site already uses (`your-store` or `your-store.myshopify.com`) |
| `COUPON_CAMPAIGN_MAX_ISSUED` | no | Soft target for the running count (`3/10`, `11/10`). Unset = unlimited. Issuing does not stop at this number |
| `COUPON_CAMPAIGN_ALERT_AT` | no | When the issued count hits this number, Mor gets one WhatsApp asking whether to raise the target. Default `8` |
| `COUPON_CAMPAIGN_HARD_STOP` | no | `true` refuses new coupons once `COUPON_CAMPAIGN_MAX_ISSUED` is reached. Default `false` |
| `COUPON_CAMPAIGN_ID` | no | Counter id (default `default`). Change it to start a fresh count |
| `SHOPIFY_ADMIN_API_VERSION` | no | Admin API version for coupons (default `2026-10`) |
| `FASHIONAI_WEBHOOK_URL` | with its secret | `POST` target when Mor's own message starts with `פאשן`, `fashion`, or `dmi`. Sent once |
| `FASHIONAI_WEBHOOK_SECRET` | with its URL | Bearer token for that `POST`. Never written to logs. If either variable is missing, FashionAI is not called |
| `KLUMIT_BOT_WEBHOOK_URL` | with its secret | `POST` target for Mor's other messages (approvals and instructions) and for staff inventory updates |
| `KLUMIT_BOT_WEBHOOK_SECRET` | with its URL | Bearer token for that `POST`. If either variable is missing, the Klumit bot is not called |

The process exits on startup if `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, or `ADMIN_KEY` is missing. A Baileys decrypt or retry failure (`SessionError`, `MessageCounterError`, or an internal `bad-request` 400 from `sendRetryRequest` / `sendPeerDataOperationMessage`, including undecryptable `fromMe` and `@lid` messages) is logged and does not exit, so the bridge keeps forwarding and can reconnect. Any other unhandled error still exits. `POST /admin/notify` and `POST /admin/reset-sessions` return **503** if the bearer they would check is empty, and **401** if the header does not match. Comparison is constant-time.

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

## `POST /admin/reset-sessions`

Clears poisoned Baileys Signal sessions on the persistent `AUTH_DIR` volume (`session-*.json`). Use this when `MessageCounterError: Key used already or never filled` survives a plain restart. Same `Authorization: Bearer` as `POST /admin/notify`.

Optional JSON body (defaults shown):

```json
{ "includeSenderKeys": false, "restart": true }
```

The handler copies `AUTH_DIR` to a sibling backup (`${AUTH_DIR}-backup-<timestamp>`), closes the active socket so it cannot rewrite stale sessions, then deletes only `session-*.json`. `sender-key-*.json` is deleted only when `includeSenderKeys` is true. `creds.json`, `pre-key-*.json`, `app-state-sync-*.json`, `manager-jids.json`, and `staff-jids.json` are never deleted, so the linked phone does not need a new QR scan.

Success → **200**:

```json
{
  "ok": true,
  "backupDir": "/data-backup-1735142400000",
  "deletedCount": 2,
  "deletedFiles": ["session-190065372352624.0.json", "session-972505368461.0.json"],
  "restarting": true
}
```

When `restart` is not `false`, the process exits after a short flush so Railway starts a clean container with `creds.json` intact.

```bash
curl -sS -X POST "$WHATSAPP_BRIDGE_URL/admin/reset-sessions" \
  -H "Authorization: Bearer ${ADMIN_API_TOKEN:-$ADMIN_KEY}" \
  -H "Content-Type: application/json" \
  -d '{}'
```

## Customer DMs forwarded to Mor

A 1:1 customer message to the business WhatsApp is saved, then forwarded to Mor (`FORWARD_TO`) with the sender name, phone, and text or media. Group chats (`@g.us`, including messages whose `participant` is a `@lid` or `@s.whatsapp.net`), `status@broadcast`, other `@broadcast` lists, and `@newsletter` chats are saved when they have content, but they are never forwarded to Mor. `notify`, `append`, and `messages.update` all use the same rule. Staff and Mor 1:1 webhooks are unchanged.

## Mor's messages (`@FashionAI` and the Klumit bot)

Inbound messages from Mor are saved first, then routed once. Mor is `from_me` false and matches the manager check: sender phone is `FORWARD_TO` (default `972542600177`), the chat or sender JID is his LID `190065372352624@lid` (a device suffix such as `:4` still matches) or another manager JID learned in `auth/manager-jids.json`, or the message quotes a message this bridge forwarded to him.

1. Starts with `תגיב` (leading whitespace ignored) — existing customer-reply command. Nothing is posted to either webhook.
2. Starts with `פאשן`, `fashion`, or `dmi` (case-insensitive, leading whitespace ignored) — `POST` to `FASHIONAI_WEBHOOK_URL` with `Authorization: Bearer ${FASHIONAI_WEBHOOK_SECRET}`.
3. Any other message from Mor, such as `מאושר אבל לא בשבת` — `POST` to `KLUMIT_BOT_WEBHOOK_URL` with `Authorization: Bearer ${KLUMIT_BOT_WEBHOOK_SECRET}`.

Customer messages, group chats, and echoes from the linked phone (`from_me` true) are never posted on this Mor path. Each target is skipped unless both its URL and secret are set. The request times out after 10 seconds. A failed call is logged without the secret and does not undo the Supabase row or stop the bridge.

```json
{
  "event": "mor_whatsapp_message",
  "target": "klumit",
  "messageId": "wamid...",
  "chatJid": "972542600177@s.whatsapp.net",
  "senderPhone": "972542600177",
  "senderName": "Mor Hayat",
  "body": "מאושר אבל לא בשבת",
  "timestamp": "2026-12-12T10:00:00.000Z"
}
```

`target` is `fashionai` or `klumit`. `timestamp` is the WhatsApp message time as ISO-8601.

## Staff inventory updates

Staff listed in `STAFF_WEBHOOK_PHONES` (starting with Moshe Hayat, `972505368461`) can send free-language inventory updates to the business WhatsApp. Those messages are saved, then posted to `KLUMIT_BOT_WEBHOOK_URL`. A photo of a bag, with or without a caption, still triggers the webhook.

Staff stay separate from Mor (`FORWARD_TO`):

- Staff JIDs and LIDs are stored in `auth/staff-jids.json`. They are never written to `auth/manager-jids.json`, so customer chats are never forwarded to staff.
- Staff messages are not forwarded to Mor as customer messages.
- `תגיב` customer replies and `פאשן` / `fashion` / `dmi` FashionAI routing run only for Mor. The same text from staff is posted to the Klumit bot as a normal staff message.
- WhatsApp `@lid` senders are matched after the staff phone is resolved (`onWhatsApp`, LID mapping) or seen. Later `@lid`-only messages from that staff member still match.
- Disappearing-message chats wrap content in `ephemeralMessage` (and Baileys also uses view-once, edited, and document-with-caption envelopes). The bridge unwraps those before parsing text, captions, or media, for staff and for Mor.
- Decrypt retries and reconnects can redeliver a staff message as `messages.upsert` `append` minutes or hours later. Staff appends still post to the Klumit bot for up to 24 hours. Customer and Mor appends keep the 3-minute live window. A successful staff post writes `forwarded_at`, so a reconnect or restart does not post the same message twice. An undecryptable ciphertext stub is ignored and does not mark the message id as processed; a later readable copy with that id still posts.
- Group chats and `from_me` echoes are ignored.

The Klumit bot `POST` uses the same bearer secret as Mor. Payload:

```json
{
  "event": "staff_whatsapp_message",
  "target": "klumit",
  "messageId": "wamid...",
  "chatJid": "972505368461@s.whatsapp.net",
  "senderPhone": "972505368461",
  "senderName": "Moshe Hayat",
  "senderRole": "staff",
  "senderJid": "972505368461@s.whatsapp.net",
  "body": "נכנס תיק שחור",
  "timestamp": "2026-12-25T09:00:00.000Z",
  "messageType": "image",
  "hasMedia": true,
  "mediaPath": "972505368461/wamid....jpg",
  "mediaUrl": "https://<project>.supabase.co/storage/v1/object/sign/klumit-whatsapp-media/...",
  "mediaMime": "image/jpeg"
}
```

`body` is the text or image caption, or `""` for a photo with no caption. `hasMedia` is true when WhatsApp attached media. `mediaPath` is the private Supabase object path from the existing upload, or `null` if that upload failed. `mediaUrl` is a signed URL for that object, valid for 24 hours, or `null` when no path is available. Text-only messages send `hasMedia: false` and null media fields.

## Personal coupons

A customer gets a code only after they ask for a discount, coupon, promo, or a better price (Hebrew or English). Other messages, including product questions, are only forwarded.

The code looks like `LORIN-KLUMIT-30`: the contact's first name in uppercase English letters, then `KLUMIT`, then the percent. A Hebrew name is transliterated (`לורין` → `LORIN`, `מור` → `MOR`). The greeting still uses the name as it appears on the contact (`היי לורין`). The code is 30% off, starts at the WhatsApp message, ends exactly 7 days later, and can be used once. It does not combine with other discounts. If a site-wide automatic discount is active and set to stack, the percent is lowered so the total cannot pass 30% (a 20% stacking sale becomes a 10% code). If that sale does not stack, the code stays 30% and replaces it instead of adding to it.

The customer reply is from צוות קלומית, says `תקף לשבוע`, and includes the exact expiry. It never uses the word בוט. Mor's WhatsApp gets a separate note that starts with `גרוק בוט:`. When `COUPON_CAMPAIGN_MAX_ISSUED` is set, that note includes the running count (`3/10`, and past the target `11/10`). At 8 (or `COUPON_CAMPAIGN_ALERT_AT`) Mor also gets one note asking whether to raise the target. Coupons keep going out past the target unless `COUPON_CAMPAIGN_HARD_STOP=true`. The same customer asking again within 7 days is reminded of the code they already have.

Issued codes are stored in Supabase table `klumit_whatsapp_coupons` (migration `supabase/migrations/create_klumit_whatsapp_coupons.sql`). Apply that migration before relying on the 7-day reminder across restarts.

## Other routes

- `POST /notify` — site notifications. Bearer `ADMIN_KEY`, body `{ "text": "..." }`, always to the manager.
- `GET /qr?key=ADMIN_KEY` — pairing page.
- `GET /pair?key=ADMIN_KEY` — refresh the 8-digit pairing code.
- `GET /recent?key=ADMIN_KEY` — latest logged rows.
- `GET /` — health JSON (`status`, no message bodies).
