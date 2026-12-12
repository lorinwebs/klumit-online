/**
 * FashionAI commands from Mor, the store manager.
 *
 * Identification matches the bridge's existing manager check (FORWARD_TO phone,
 * learned manager JIDs, or a quote of a message forwarded to him), and also
 * Mor's known WhatsApp LID. Messages are inbound (`from_me = false`); echoes
 * from the linked business account are not his.
 */

/** Mor's WhatsApp LID (`190065372352624@lid`). */
export const MOR_MANAGER_LID = '190065372352624@lid';

/** Default `FORWARD_TO` phone, digits with country code. */
export const MOR_FORWARD_PHONE = '972542600177';

export const FASHION_WEBHOOK_TIMEOUT_MS = 10_000;

const FASHION_PREFIX = /^(?:פאשן|fashion|dmi)/iu;
const REPLY_PREFIX = /^תגיב/u;

export function commandText(text) {
  return typeof text === 'string' ? text.trimStart() : '';
}

/** Body starts with תגיב, ignoring leading whitespace. */
export function isReplyCommand(text) {
  return REPLY_PREFIX.test(commandText(text));
}

/**
 * Body starts with פאשן, fashion, or dmi.
 * Leading whitespace is ignored and the Latin prefixes are case-insensitive.
 * A תגיב reply is never a FashionAI command.
 */
export function isFashionAiCommand(text) {
  const command = commandText(text);
  if (!command || isReplyCommand(command)) return false;
  return FASHION_PREFIX.test(command);
}

function bareJid(jid) {
  if (typeof jid !== 'string' || !jid) return '';
  return jid.replace(/:\d+(?=@)/, '');
}

function isKnownMorLid(jid) {
  return bareJid(jid) === MOR_MANAGER_LID;
}

/**
 * @param {object} identity
 * @param {boolean} [identity.fromMe]
 * @param {boolean} [identity.isGroup]
 * @param {string|null} [identity.senderPhone]
 * @param {string|null} [identity.chatJid]
 * @param {string|null} [identity.senderJid]
 * @param {string|null} [identity.forwardPhone] `FORWARD_TO`, already normalized
 * @param {Set<string>|Iterable<string>|null} [identity.managerJids] JIDs learned when Mor writes
 * @param {string|null} [identity.quotedForwardChat] customer chat behind a quoted forward, or null
 */
export function isMorInbound({
  fromMe = false,
  isGroup = false,
  senderPhone = null,
  chatJid = null,
  senderJid = null,
  forwardPhone = null,
  managerJids = null,
  quotedForwardChat = null,
} = {}) {
  if (fromMe || isGroup) return false;
  const jids = managerJids instanceof Set ? managerJids : new Set(managerJids || []);
  const phoneMatch = senderPhone != null && forwardPhone != null && senderPhone === forwardPhone;
  return (
    phoneMatch ||
    jids.has(chatJid) ||
    jids.has(senderJid) ||
    isKnownMorLid(chatJid) ||
    isKnownMorLid(senderJid) ||
    quotedForwardChat !== null
  );
}

export function shouldForwardToFashionAi(text, identity) {
  return isFashionAiCommand(text) && isMorInbound(identity);
}

export function fashionWebhookPayload(payload) {
  return {
    event: 'mor_whatsapp_command',
    messageId: payload.messageId,
    chatJid: payload.chatJid,
    senderPhone: payload.senderPhone ?? null,
    senderName: payload.senderName ?? null,
    body: payload.body,
    timestamp: payload.timestamp,
  };
}

function redact(value, secret) {
  let text = String(value ?? '');
  if (secret) text = text.split(secret).join('[redacted]');
  return text.slice(0, 200);
}

async function drain(response) {
  try {
    if (typeof response?.arrayBuffer === 'function') await response.arrayBuffer();
  } catch {
    // Unread bodies must not surface as bridge failures.
  }
}

/**
 * POST one eligible command to FashionAI.
 * Never throws. No request is made unless both `url` and `secret` are set
 * and the message is from Mor and starts with a fashion prefix.
 * `secret` is not written to logs.
 */
export async function postFashionAiCommand(payload, options = {}) {
  const url = String(options.url ?? '').trim();
  const secret = String(options.secret ?? '').trim();
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? FASHION_WEBHOOK_TIMEOUT_MS;
  const log = options.log ?? console;

  if (!url || !secret) return { sent: false, reason: 'not_configured' };
  if (!shouldForwardToFashionAi(payload?.body, options.identity)) {
    return { sent: false, reason: 'not_eligible' };
  }

  const body = fashionWebhookPayload(payload);

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    await drain(response);
    if (!response.ok) {
      try {
        log.error('FashionAI webhook failed', response.status);
      } catch {
        // Logging must not crash the bridge.
      }
      return { sent: false, reason: 'http_error', status: response.status };
    }
    return { sent: true, status: response.status };
  } catch (error) {
    try {
      log.error('FashionAI webhook error', redact(error?.message || error, secret));
    } catch {
      // Logging must not crash the bridge.
    }
    return { sent: false, reason: 'network_error' };
  }
}
