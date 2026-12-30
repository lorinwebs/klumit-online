/**
 * Inbound WhatsApp routing windows and staff-webhook catch-up.
 *
 * Baileys often delivers a message as `messages.upsert` with `type: 'append'`
 * after a decrypt retry (`MessageCounterError`) or reconnect. Those copies can
 * arrive minutes or hours late. Customer forwards still use a short live
 * window so history dumps are not replayed. Staff inventory messages get a
 * longer catch-up window, with persisted `forwarded_at` so a reconnect never
 * posts the same staff message twice.
 *
 * Undecryptable ciphertext stubs (`messageStubType === 2` / no content) are
 * ignored and must never claim a message id. A later readable copy with the
 * same id still has to reach the staff webhook.
 */

import { parseMessageContent } from './message-content.mjs';
import { dispatchStaffWhatsAppWebhook } from './staff-webhook.mjs';

/** Customer / Mor appends older than this are treated as history replay. */
export const LIVE_APPEND_MAX_AGE_MS = 3 * 60_000;

/** Staff appends may still trigger the webhook inside this catch-up window. */
export const STAFF_APPEND_CATCHUP_MS = 24 * 60 * 60_000;

/** Baileys `WAMessageStubType.CIPHERTEXT`. */
export const CIPHERTEXT_STUB_TYPE = 2;

function jidServer(jid) {
  const value = String(jid || '');
  const at = value.lastIndexOf('@');
  return at >= 0 ? value.slice(at + 1).toLowerCase() : '';
}

/** WhatsApp group JIDs, including a device suffix such as `:4@g.us`. */
export function isGroupJid(jid) {
  if (!jid) return false;
  const bare = String(jid).replace(/:\d+(?=@)/, '');
  return jidServer(bare) === 'g.us' || bare.endsWith('@g.us');
}

/** Status, broadcast lists, and newsletters are never customer DMs. */
export function isBroadcastOrNewsletterJid(jid) {
  if (!jid) return false;
  const bare = String(jid).replace(/:\d+(?=@)/, '');
  const server = jidServer(bare);
  return bare === 'status@broadcast' || server === 'broadcast' || server === 'newsletter';
}

/**
 * True for group traffic even when the sender is addressed by LID or phone.
 * Baileys group keys keep `remoteJid` as `@g.us` and put the sender in
 * `participant` / `participantLid` / `participantPn`.
 */
export function isGroupInbound(key = {}) {
  const jids = [key.remoteJid, key.remoteJidAlt, key.chatJid, key.senderJid];
  if (jids.some((jid) => isGroupJid(jid))) return true;
  return Boolean(key.participant || key.participantAlt || key.participantLid || key.participantPn);
}

export function isNonDirectChat(key = {}) {
  if (isGroupInbound(key)) return true;
  return [key.remoteJid, key.remoteJidAlt, key.chatJid].some((jid) => isBroadcastOrNewsletterJid(jid));
}

/**
 * 1:1 customer DMs may be forwarded to Mor. Groups, broadcasts, staff, Mor,
 * and from_me echoes never are.
 */
export function shouldForwardCustomerToManager({
  key = {},
  fromMe = false,
  isStaff = false,
  isManager = false,
} = {}) {
  if (fromMe || isStaff || isManager) return false;
  if (isNonDirectChat(key)) return false;
  return Boolean(key.remoteJid || key.chatJid);
}

export function messageTimestampMs(messageTimestamp) {
  const ts = Number(String(messageTimestamp ?? '')) * 1000;
  return Number.isFinite(ts) && ts > 0 ? ts : null;
}

export function messageAgeMs(messageTimestamp, now = Date.now()) {
  const ts = messageTimestampMs(messageTimestamp);
  if (ts == null) return null;
  return now - ts;
}

/**
 * True when this upsert has no readable content yet (ciphertext stub, empty
 * payload, protocol message). Callers must return without recording the
 * message id in any webhook / processed set.
 */
export function isUndecryptableStub(msg) {
  if (!msg || typeof msg !== 'object') return true;
  if (Number(msg.messageStubType) === CIPHERTEXT_STUB_TYPE) return true;
  return parseMessageContent(msg.message) == null;
}

/**
 * Whether an inbound upsert should be forwarded or posted to a webhook.
 * `notify` is always live. `append` uses the 3-minute window for non-staff
 * and the 24-hour catch-up window for staff.
 */
export function inboundForwardDecision({
  upsertType,
  messageTimestamp,
  fromMe = false,
  isStaff = false,
  now = Date.now(),
} = {}) {
  if (fromMe) return { forward: false, reason: 'skip_from_me' };
  if (upsertType !== 'notify' && upsertType !== 'append') {
    return { forward: false, reason: 'skip_upsert_type' };
  }
  if (upsertType !== 'append') return { forward: true, reason: 'live' };

  const ageMs = messageAgeMs(messageTimestamp, now);
  if (ageMs == null) {
    return { forward: false, reason: isStaff ? 'skip_old_staff_append' : 'skip_old_append' };
  }

  const maxAgeMs = isStaff ? STAFF_APPEND_CATCHUP_MS : LIVE_APPEND_MAX_AGE_MS;
  if (ageMs > maxAgeMs) {
    return { forward: false, reason: isStaff ? 'skip_old_staff_append' : 'skip_old_append' };
  }

  if (isStaff && ageMs > LIVE_APPEND_MAX_AGE_MS) {
    return { forward: true, reason: 'staff_catchup' };
  }
  return { forward: true, reason: 'live_append' };
}

/** In-memory claim or persisted `forwarded_at` means this staff id already posted. */
export function staffWebhookAlreadyHandled({ forwardedAt = null, seenIds = null, messageId = null } = {}) {
  if (forwardedAt) return true;
  if (seenIds && messageId && seenIds.has(messageId)) return true;
  return false;
}

/**
 * Whether this staff delivery should POST.
 * New rows always may post. A duplicate row may post only when it is a late
 * staff `append` whose first save happened more than 3 minutes after the
 * WhatsApp timestamp — the production drop path — and `forwarded_at` is still
 * empty. Live staff messages that already posted before this marker existed
 * arrived on time, so a later history replay does not post them again.
 */
export function staffWebhookShouldPost({
  inserted = false,
  forwardedAt = null,
  createdAt = null,
  waTimestamp = null,
  decisionReason = null,
} = {}) {
  if (forwardedAt) return false;
  if (inserted) return true;
  if (decisionReason !== 'staff_catchup') return false;
  const created = Date.parse(createdAt);
  const wa = Date.parse(waTimestamp);
  if (!Number.isFinite(created) || !Number.isFinite(wa)) return true;
  return created - wa > LIVE_APPEND_MAX_AGE_MS;
}

/**
 * Decide and, when eligible, POST one staff inbound message.
 * Used by the bridge and by unit tests. Never claims an id for a stub.
 */
export async function routeStaffInboundWebhook({
  msg,
  upsertType,
  now = Date.now(),
  isStaff = false,
  forwardedAt = null,
  seenIds = null,
  identity = null,
  body = '',
  senderPhone = null,
  senderName = null,
  senderJid = null,
  timestamp = null,
  hasMedia = false,
  mediaPath = null,
  mediaUrl = null,
  mediaMime = null,
  messageType = null,
  env = process.env,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (isUndecryptableStub(msg)) {
    return { sent: false, target: null, reason: 'undecryptable', claimed: false };
  }

  const decision = inboundForwardDecision({
    upsertType,
    messageTimestamp: msg?.messageTimestamp,
    fromMe: Boolean(msg?.key?.fromMe),
    isStaff,
    now,
  });
  if (!decision.forward) {
    return { sent: false, target: null, reason: decision.reason, claimed: false };
  }

  const messageId = msg?.key?.id || null;
  if (staffWebhookAlreadyHandled({ forwardedAt, seenIds, messageId })) {
    return { sent: false, target: 'klumit', reason: 'duplicate', claimed: false };
  }

  const result = await dispatchStaffWhatsAppWebhook({
    identity,
    isStaff,
    fresh: true,
    seenIds,
    messageId,
    chatJid: msg?.key?.remoteJid || null,
    senderPhone,
    senderName,
    senderJid,
    body,
    timestamp,
    hasMedia,
    mediaPath,
    mediaUrl,
    mediaMime,
    messageType,
    env,
    fetchImpl,
  });
  return { ...result, claimed: Boolean(result.sent || result.reason === 'duplicate') };
}
