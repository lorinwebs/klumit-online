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

## Other routes

- `POST /notify` — site notifications. Bearer `ADMIN_KEY`, body `{ "text": "..." }`, always to the manager.
- `GET /qr?key=ADMIN_KEY` — pairing page.
- `GET /pair?key=ADMIN_KEY` — refresh the 8-digit pairing code.
- `GET /recent?key=ADMIN_KEY` — latest logged rows.
- `GET /` — health JSON (`status`, no message bodies).
