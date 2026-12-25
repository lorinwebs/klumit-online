/**
 * Staff WhatsApp senders (`STAFF_WEBHOOK_PHONES`) post inventory updates to the Klumit bot.
 *
 * Staff are not the manager. Their JIDs stay in `auth/staff-jids.json`, never in
 * `auth/manager-jids.json`. Customer chats are not forwarded to staff, and staff
 * messages do not run `תגיב` replies or FashionAI routing.
 */

import { normalizeLid, normalizePhone } from './admin-notify.mjs';
import { MOR_WEBHOOK_TIMEOUT_MS, publicWebhookError } from './mor-webhook.mjs';

export const STAFF_WEBHOOK_TIMEOUT_MS = MOR_WEBHOOK_TIMEOUT_MS;
export const STAFF_MEDIA_URL_TTL_SEC = 24 * 60 * 60;
export const STAFF_SENDER_ROLE = 'staff';

export function bareJid(jid) {
  if (typeof jid !== 'string' || !jid) return '';
  return jid.replace(/:\d+(?=@)/, '');
}

/**
 * Comma-separated phones, digits with country code.
 * `FORWARD_TO` is dropped so the manager never becomes a staff sender.
 */
export function parseStaffPhones(raw, { excludePhone = null } = {}) {
  const phones = [];
  const seen = new Set();
  const excluded = excludePhone ? normalizePhone(excludePhone) : '';
  for (const part of String(raw ?? '').split(',')) {
    const phone = normalizePhone(part);
    if (!phone || phone.length < 8 || phone.length > 15) continue;
    if (excluded && phone === excluded) continue;
    if (seen.has(phone)) continue;
    seen.add(phone);
    phones.push(phone);
  }
  return phones;
}

export function emptyStaffMapping() {
  return { byPhone: {} };
}

function jidList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value) return [value];
  return [];
}

/** Load `{ byPhone: { "9725…": ["…@lid"] } }` or a bare phone→JIDs object. */
export function parseStaffMapping(value) {
  const mapping = emptyStaffMapping();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return mapping;
  const source = value.byPhone && typeof value.byPhone === 'object' && !Array.isArray(value.byPhone) ? value.byPhone : value;
  for (const [phoneRaw, jids] of Object.entries(source)) {
    if (phoneRaw === 'byPhone') continue;
    const phone = normalizePhone(phoneRaw);
    if (!phone || phone.length < 8) continue;
    for (const jid of jidList(jids)) addStaffJid(mapping, phone, jid);
  }
  return mapping;
}

export function addStaffJid(mapping, phone, jid) {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone || typeof jid !== 'string') return false;
  const clean = jid.trim();
  if (!clean) return false;
  if (!mapping.byPhone[normalizedPhone]) mapping.byPhone[normalizedPhone] = [];
  const list = mapping.byPhone[normalizedPhone];
  const bare = bareJid(clean);
  if (list.some((existing) => existing === clean || bareJid(existing) === bare)) return false;
  list.push(bare || clean);
  return true;
}

export function configuredStaffJids(mapping, staffPhones) {
  const allowed = new Set(staffPhones || []);
  const jids = new Set();
  for (const phone of allowed) jids.add(`${phone}@s.whatsapp.net`);
  for (const [phone, list] of Object.entries(mapping?.byPhone || {})) {
    if (!allowed.has(phone)) continue;
    for (const jid of list || []) {
      if (!jid) continue;
      jids.add(jid);
      const bare = bareJid(jid);
      if (bare) jids.add(bare);
    }
  }
  return jids;
}

export function phoneForStaffJid(mapping, jid, staffPhones) {
  if (!jid) return null;
  const allowed = new Set(staffPhones || []);
  const target = bareJid(jid);
  if (!target) return null;
  for (const phone of allowed) {
    if (target === `${phone}@s.whatsapp.net`) return phone;
  }
  for (const [phone, list] of Object.entries(mapping?.byPhone || {})) {
    if (!allowed.has(phone)) continue;
    if ((list || []).some((item) => item === jid || bareJid(item) === target)) return phone;
  }
  return null;
}

export function staffPhoneFromIdentity({
  senderPhone = null,
  chatJid = null,
  senderJid = null,
  resolvedPhone = null,
  staffPhones = [],
  staffMapping = null,
} = {}) {
  const allowed = new Set(staffPhones || []);
  if (!allowed.size) return null;
  const direct = senderPhone ? normalizePhone(senderPhone) : '';
  if (direct && allowed.has(direct)) return direct;
  const resolved = resolvedPhone ? normalizePhone(resolvedPhone) : '';
  if (resolved && allowed.has(resolved)) return resolved;
  return (
    phoneForStaffJid(staffMapping, senderJid, staffPhones) ||
    phoneForStaffJid(staffMapping, chatJid, staffPhones) ||
    null
  );
}

/**
 * Staff inbound: not from_me, not a group, and the sender matches a configured
 * staff phone or a JID/LID learned for that phone.
 */
export function isStaffInbound({
  fromMe = false,
  isGroup = false,
  senderPhone = null,
  chatJid = null,
  senderJid = null,
  resolvedPhone = null,
  staffPhones = [],
  staffMapping = null,
} = {}) {
  if (fromMe || isGroup) return false;
  return Boolean(
    staffPhoneFromIdentity({
      senderPhone,
      chatJid,
      senderJid,
      resolvedPhone,
      staffPhones,
      staffMapping,
    })
  );
}

export function staffJidCandidates(jids) {
  const out = [];
  for (const jid of jids || []) {
    if (typeof jid !== 'string' || !jid.trim()) continue;
    const clean = jid.trim();
    if (!out.includes(clean)) out.push(clean);
    const bare = bareJid(clean);
    if (bare && !out.includes(bare)) out.push(bare);
    if (clean.endsWith('@lid') || bare.endsWith('@lid')) {
      const lid = normalizeLid(bare.replace(/@lid$/, ''));
      if (lid && !out.includes(lid)) out.push(lid);
    }
  }
  return out;
}

export function staffWebhookPayload({
  messageId = null,
  chatJid = null,
  senderPhone = null,
  senderName = null,
  senderJid = null,
  body = '',
  timestamp = null,
  hasMedia = false,
  mediaPath = null,
  mediaUrl = null,
  mediaMime = null,
  messageType = null,
} = {}) {
  return {
    event: 'staff_whatsapp_message',
    target: 'klumit',
    messageId,
    chatJid,
    senderPhone: senderPhone ?? null,
    senderName: senderName ?? null,
    senderRole: STAFF_SENDER_ROLE,
    senderJid: senderJid ?? null,
    body: body ?? '',
    timestamp,
    messageType: messageType ?? null,
    hasMedia: Boolean(hasMedia),
    mediaPath: mediaPath ?? null,
    mediaUrl: mediaUrl ?? null,
    mediaMime: mediaMime ?? null,
  };
}

function configuredKlumitTarget(env) {
  const url = String(env?.KLUMIT_BOT_WEBHOOK_URL ?? '').trim();
  const secret = String(env?.KLUMIT_BOT_WEBHOOK_SECRET ?? '').trim();
  if (!url || !secret) return null;
  return { url, secret };
}

function claimOnce(seen, messageId) {
  if (!messageId || seen.has(messageId)) return false;
  seen.add(messageId);
  if (seen.size > 5000) seen.delete(seen.values().next().value);
  return true;
}

/**
 * POST a staff message to the Klumit bot. Never throws.
 * Image-only messages still post, with `hasMedia` and the Storage reference.
 */
export async function dispatchStaffWhatsAppWebhook({
  fromMe = false,
  isGroup = false,
  isStaff = false,
  identity = null,
  fresh = true,
  seenIds = null,
  messageId = null,
  chatJid = null,
  senderPhone = null,
  senderName = null,
  senderJid = null,
  body = '',
  timestamp = null,
  hasMedia = false,
  mediaPath = null,
  mediaUrl = null,
  mediaMime = null,
  messageType = null,
  env = process.env,
  fetchImpl = globalThis.fetch,
  timeoutMs = STAFF_WEBHOOK_TIMEOUT_MS,
  createTimeout = (ms) => AbortSignal.timeout(ms),
} = {}) {
  if (fresh === false) return { sent: false, target: null, reason: 'duplicate' };

  const staff = identity ? isStaffInbound(identity) : Boolean(isStaff) && !fromMe && !isGroup;
  if (!staff) return { sent: false, target: null, reason: 'not_routed' };

  const config = configuredKlumitTarget(env);
  if (!config) return { sent: false, target: 'klumit', reason: 'unconfigured' };

  if (seenIds && !claimOnce(seenIds, messageId)) {
    return { sent: false, target: 'klumit', reason: 'duplicate' };
  }

  const payload = staffWebhookPayload({
    messageId,
    chatJid,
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
  });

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
      console.error('staff webhook rejected', response?.status ?? 0);
      return { sent: false, target: 'klumit', reason: 'http', status: response?.status ?? 0 };
    }
    return { sent: true, target: 'klumit', status: response.status };
  } catch (error) {
    console.error('staff webhook failed', publicWebhookError(error, config.secret));
    return { sent: false, target: 'klumit', reason: 'error' };
  }
}
