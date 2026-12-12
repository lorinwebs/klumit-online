/**
 * Real-time routing of Mor's own WhatsApp messages to @FashionAI or the Klumit bot.
 * Customer messages are not routed. "תגיב" stays a local bridge reply and is not posted.
 * One POST helper serves both webhooks. Fashion commands are not posted a second time.
 */

import { isFashionAiCommand, isMorInbound, isReplyCommand } from './fashion-command.mjs';

export const MOR_WEBHOOK_TIMEOUT_MS = 10_000;

const TARGETS = {
  fashionai: {
    urlKey: 'FASHIONAI_WEBHOOK_URL',
    secretKey: 'FASHIONAI_WEBHOOK_SECRET',
  },
  klumit: {
    urlKey: 'KLUMIT_BOT_WEBHOOK_URL',
    secretKey: 'KLUMIT_BOT_WEBHOOK_SECRET',
  },
};

/** "תגיב" (no webhook), "fashionai", or "klumit". Leading whitespace is ignored. */
export function classifyMorBody(body) {
  if (isReplyCommand(body)) return null;
  if (isFashionAiCommand(body)) return 'fashionai';
  return 'klumit';
}

/**
 * Webhook target for one inbound message.
 * With `identity`, Mor is recognized the same way as manager commands
 * (FORWARD_TO, learned JID, known LID, or a quoted forward).
 * Everyone else, including from_me echoes, returns null (zero webhook calls).
 */
export function routeMorWebhook({ fromMe = false, isManager = false, body, identity } = {}) {
  if (identity) {
    if (!isMorInbound(identity)) return null;
  } else if (fromMe || !isManager) {
    return null;
  }
  return classifyMorBody(body);
}

export function whatsappTimestampIso(messageTimestamp, now = Date.now()) {
  const ms = Number(String(messageTimestamp)) * 1000;
  if (!Number.isFinite(ms) || ms <= 0) return new Date(now).toISOString();
  return new Date(ms).toISOString();
}

function configuredTarget(target, env) {
  const spec = TARGETS[target];
  if (!spec) return null;
  const url = String(env?.[spec.urlKey] ?? '').trim();
  const secret = String(env?.[spec.secretKey] ?? '').trim();
  if (!url || !secret) return null;
  return { url, secret };
}

/** Drop the secret if a transport error echoes it. Never log the secret itself. */
export function publicWebhookError(error, secret) {
  const name = error?.name;
  let message = name === 'TimeoutError' || name === 'AbortError' ? 'timeout' : String(error?.message || name || 'error');
  if (secret) message = message.split(secret).join('[redacted]');
  return message.slice(0, 180);
}

function claimOnce(seen, messageId) {
  if (!messageId || seen.has(messageId)) return false;
  seen.add(messageId);
  if (seen.size > 5000) seen.delete(seen.values().next().value);
  return true;
}

/**
 * POST `{ event: "mor_whatsapp_message", target, ... }` when this message is Mor's
 * and the matching URL + secret are both set. Never throws.
 */
export async function dispatchMorWhatsAppWebhook({
  fromMe = false,
  isManager = false,
  body = '',
  identity = null,
  fresh = true,
  seenIds = null,
  messageId = null,
  chatJid = null,
  senderPhone = null,
  senderName = null,
  timestamp = null,
  env = process.env,
  fetchImpl = globalThis.fetch,
  timeoutMs = MOR_WEBHOOK_TIMEOUT_MS,
  createTimeout = (ms) => AbortSignal.timeout(ms),
} = {}) {
  if (fresh === false) return { sent: false, target: null, reason: 'duplicate' };

  const target = routeMorWebhook({ fromMe, isManager, body, identity });
  if (!target) return { sent: false, target: null, reason: 'not_routed' };

  const config = configuredTarget(target, env);
  if (!config) return { sent: false, target, reason: 'unconfigured' };

  if (seenIds && !claimOnce(seenIds, messageId)) {
    return { sent: false, target, reason: 'duplicate' };
  }

  const payload = {
    event: 'mor_whatsapp_message',
    target,
    messageId,
    chatJid,
    senderPhone: senderPhone ?? null,
    senderName: senderName ?? null,
    body: body ?? '',
    timestamp,
  };

  try {
    const response = await fetchImpl(config.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.secret}`,
      },
      body: JSON.stringify(payload),
      signal: createTimeout(timeoutMs),
    });
    if (!response?.ok) {
      console.error('mor webhook rejected', target, response?.status ?? 0);
      return { sent: false, target, reason: 'http', status: response?.status ?? 0 };
    }
    return { sent: true, target, status: response.status };
  } catch (error) {
    console.error('mor webhook failed', target, publicWebhookError(error, config.secret));
    return { sent: false, target, reason: 'error' };
  }
}
