import http from 'node:http';
import path from 'node:path';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import pino from 'pino';
import QRCode from 'qrcode';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';
import makeWASocket, {
  Browsers,
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import {
  authorizeBearer,
  collectTargets,
  deliveryMode,
  handleAdminNotifyHttp,
  normalizeLid,
  normalizePhone,
  readJson,
  resolveNotifyToken,
  sendFirstAccepted,
} from './admin-notify.mjs';
import { handlePersonalCouponMessage } from './coupon-flow.mjs';
import { createSupabaseCouponStore } from './coupon-store.mjs';
import { MOR_FORWARD_PHONE, MOR_MANAGER_LID, isMorInbound } from './fashion-command.mjs';
import {
  inboundForwardDecision,
  isBroadcastOrNewsletterJid,
  isGroupInbound,
  isUndecryptableStub,
  messageAgeMs,
  shouldForwardCustomerToManager,
  staffWebhookShouldPost,
} from './inbound-routing.mjs';
import { dispatchMorWhatsAppWebhook } from './mor-webhook.mjs';
import {
  messageContentKeys,
  messageWithUnwrappedContent,
  parseMessageContent,
  quotedStanzaId,
} from './message-content.mjs';
import { installProcessGuard } from './process-guard.mjs';
import { handleResetSessionsHttp, SESSION_RESET_FLUSH_MS } from './session-reset.mjs';
import { createShopifyDiscountClient } from './shopify-discount.mjs';
import {
  STAFF_MEDIA_URL_TTL_SEC,
  addStaffJid,
  dispatchStaffWhatsAppWebhook,
  emptyStaffMapping,
  parseStaffMapping,
  parseStaffPhones,
  staffJidCandidates,
  staffPhoneFromIdentity,
} from './staff-webhook.mjs';

const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  ADMIN_KEY,
  FORWARD_TO = MOR_FORWARD_PHONE,
  // Business WhatsApp being linked (digits + country code). Used for 8-digit pairing code.
  PAIRING_PHONE = '972549903139',
  AUTH_DIR = './auth',
  PORT = '3000',
} = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !ADMIN_KEY) {
  console.error('Missing env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_KEY are required');
  process.exit(1);
}

// Baileys decrypt retries reject off our promise chain. Stay up for those; still exit on anything else.
installProcessGuard();

const TABLE = 'klumit_whatsapp_messages';
const BUCKET = 'klumit-whatsapp-media';

/** Bearer for POST /admin/notify. ADMIN_API_TOKEN when set, otherwise the existing ADMIN_KEY. */
function adminNotifyToken() {
  return resolveNotifyToken(process.env.ADMIN_API_TOKEN, ADMIN_KEY);
}

const FORWARD_PHONE = normalizePhone(FORWARD_TO);
const FORWARD_JID = `${FORWARD_PHONE}@s.whatsapp.net`;
const DEFAULT_PAIRING_PHONE = normalizePhone(PAIRING_PHONE);
const STAFF_PHONES = parseStaffPhones(process.env.STAFF_WEBHOOK_PHONES, { excludePhone: FORWARD_PHONE });

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
  realtime: { transport: ws }, // Node 20 has no native WebSocket
});
const couponStore = createSupabaseCouponStore(supabase);
const couponShopify = createShopifyDiscountClient();
const logger = pino({ level: 'warn' });

function webhookConfigured(url, secret) {
  return Boolean(String(url || '').trim() && String(secret || '').trim());
}
console.log(
  webhookConfigured(process.env.FASHIONAI_WEBHOOK_URL, process.env.FASHIONAI_WEBHOOK_SECRET)
    ? 'FashionAI webhook forwarding enabled'
    : 'FashionAI webhook forwarding disabled'
);
console.log(
  webhookConfigured(process.env.KLUMIT_BOT_WEBHOOK_URL, process.env.KLUMIT_BOT_WEBHOOK_SECRET)
    ? 'Klumit bot webhook forwarding enabled'
    : 'Klumit bot webhook forwarding disabled'
);
console.log(
  STAFF_PHONES.length
    ? `Staff webhook senders configured: ${STAFF_PHONES.length}`
    : 'Staff webhook senders disabled'
);

const REPLY_CMD = /^\s*תגיב\s+([\s\S]+)$/;

// WhatsApp may address the manager by LID instead of phone, so his chat JIDs are learned and persisted
const MANAGER_FILE = path.join(AUTH_DIR, 'manager-jids.json');
const managerJids = new Set();
/** Message ids already handed to one Mor webhook. A redelivery does not POST again. */
const morWebhookIds = new Set();

// Staff JIDs / LIDs stay in a separate file so customer chats are never forwarded to staff.
const STAFF_FILE = path.join(AUTH_DIR, 'staff-jids.json');
let staffMapping = emptyStaffMapping();
const staffWebhookIds = new Set();
let staffLookupDone = false;
let staffLookupAt = 0;
const STAFF_LOOKUP_COOLDOWN_MS = 60_000;

async function loadManagerJids() {
  try {
    for (const jid of JSON.parse(await readFile(MANAGER_FILE, 'utf8'))) managerJids.add(jid);
  } catch {
    // first run – nothing learned yet
  }
}

async function rememberManagerJid(jid) {
  if (!jid || managerJids.has(jid)) return;
  managerJids.add(jid);
  console.log('learned manager jid', jid);
  try {
    await mkdir(AUTH_DIR, { recursive: true });
    await writeFile(MANAGER_FILE, JSON.stringify([...managerJids]));
  } catch (e) {
    console.error('failed to persist manager jids', e?.message || e);
  }
}

async function persistStaffJids() {
  await mkdir(AUTH_DIR, { recursive: true });
  await writeFile(STAFF_FILE, JSON.stringify(staffMapping, null, 2));
}

async function loadStaffJids() {
  try {
    staffMapping = parseStaffMapping(JSON.parse(await readFile(STAFF_FILE, 'utf8')));
  } catch {
    staffMapping = emptyStaffMapping();
  }
  for (const phone of STAFF_PHONES) addStaffJid(staffMapping, phone, `${phone}@s.whatsapp.net`);
}

function isReservedManagerJid(jid) {
  if (!jid) return false;
  const bare = String(jid).replace(/:\d+(?=@)/, '');
  return (
    managerJids.has(jid) ||
    managerJids.has(bare) ||
    jid === FORWARD_JID ||
    bare === FORWARD_JID ||
    bare === MOR_MANAGER_LID
  );
}

async function rememberStaffJid(phone, jid) {
  if (!STAFF_PHONES.includes(phone) || !jid || isReservedManagerJid(jid)) return;
  if (!addStaffJid(staffMapping, phone, jid)) return;
  console.log('learned staff jid', phone, jid);
  try {
    await persistStaffJids();
  } catch (e) {
    console.error('failed to persist staff jids', e?.message || e);
  }
}

async function rememberStaffIdentity(phone, jids) {
  for (const jid of staffJidCandidates(jids)) await rememberStaffJid(phone, jid);
}

let currentQr = null;
let pairingCode = null;
let pairingCodeAt = 0; // Date.now() when code was issued — WhatsApp codes die in ~1 min
let pairingError = null;
let pairingInFlight = false;
let pairingRequestedForSession = false;
let status = 'starting';
let activeSock = null;
let liveSock = null; // socket while connecting (needed for requestPairingCode before "open")
let sessionWritesPaused = false;
let sessionResetInProgress = false;
let resolvedForwardJid = FORWARD_JID;
/** Last inbound/forward breadcrumb for / health checks (no message bodies). */
let lastEvent = null;

function noteEvent(type, detail = {}) {
  lastEvent = { type, at: new Date().toISOString(), ...detail };
}

const PAIRING_TTL_MS = 45_000;

function pairingCodeAgeMs() {
  return pairingCodeAt ? Date.now() - pairingCodeAt : Infinity;
}

function formatPairingCode(code) {
  const clean = String(code || '').replace(/\W/g, '');
  if (clean.length === 8) return `${clean.slice(0, 4)}-${clean.slice(4)}`;
  return clean || String(code || '');
}

async function ensurePairingCode(sock, phone, { force = false } = {}) {
  if (!sock || sock.authState?.creds?.registered) return pairingCode;
  if (pairingInFlight) return pairingCode;
  const stale = pairingCodeAgeMs() > PAIRING_TTL_MS;
  if (pairingCode && !force && !stale) return pairingCode;

  const number = normalizePhone(phone);
  if (!number || number.length < 10) {
    pairingError = 'invalid_phone';
    throw new Error('invalid_phone');
  }

  pairingInFlight = true;
  pairingError = null;
  try {
    const code = await sock.requestPairingCode(number);
    pairingCode = typeof code === 'string' ? code : String(code);
    pairingCodeAt = Date.now();
    status = 'waiting_for_pair';
    console.log('pairing code ready for', number, formatPairingCode(pairingCode));
    return pairingCode;
  } catch (e) {
    pairingError = String(e?.message || e).slice(0, 200);
    console.error('requestPairingCode failed', pairingError);
    throw e;
  } finally {
    pairingInFlight = false;
  }
}

function clearPairingState() {
  pairingCode = null;
  pairingCodeAt = 0;
  pairingError = null;
  pairingInFlight = false;
  pairingRequestedForSession = false;
}

// ---------------------------------------------------------------------------
// Message parsing
// ---------------------------------------------------------------------------

/** Returns { type, text, media?: { kind, mime, fileName } } or null for non-content messages. */
function parse(m) {
  return parseMessageContent(m);
}

function phoneOf(jid) {
  if (!jid || !jid.endsWith('@s.whatsapp.net')) return null;
  return jid.split('@')[0].split(':')[0];
}

const TYPE_LABEL = {
  text: '',
  image: '🖼️ תמונה',
  video: '🎥 סרטון',
  audio: '🎤 הודעה קולית',
  document: '📄 מסמך',
  sticker: '🙂 סטיקר',
  location: '📍 מיקום',
  contact: '👤 איש קשר',
};

// ---------------------------------------------------------------------------
// Manager reply: Mor replies to a forwarded message with "תגיב <text>"
// ---------------------------------------------------------------------------

/** Customer chat behind a forwarded message, or null. Only the manager ever receives forwarded messages. */
async function findForwardedChat(quotedId) {
  if (!quotedId) return null;
  const { data, error } = await supabase
    .from(TABLE)
    .select('chat_jid')
    .contains('forward_message_ids', [quotedId])
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`lookup failed: ${error.message}`);
  return data?.chat_jid || null;
}

async function handleManagerCommand(sock, managerChat, targetChat, text) {
  const reply = text.match(REPLY_CMD)?.[1]?.trim();
  if (!reply) return; // not a reply command → nothing to do

  if (!targetChat) {
    await sock.sendMessage(managerChat, {
      text: '❗ כדי לשלוח ללקוח, יש לעשות Reply על ההודעה שהועברה ולכתוב "תגיב ..."',
    });
    return;
  }

  try {
    await sock.sendMessage(targetChat, { text: reply });
  } catch (e) {
    await sock.sendMessage(managerChat, { text: `❌ השליחה ללקוח נכשלה: ${e?.message || e}` });
    throw e;
  }
  await sock.sendMessage(managerChat, { text: '✅ נשלח ללקוח' });
}

// ---------------------------------------------------------------------------
// Handler: save to DB, then forward
// ---------------------------------------------------------------------------

function lidFromMapping(sock, pnJid = FORWARD_JID) {
  try {
    return normalizeLid(sock.signalRepository?.lidMapping?.getLIDForPN?.(pnJid));
  } catch {
    return null;
  }
}

async function lookupOnWhatsApp(sock, phone, failLabel) {
  try {
    const results = await sock.onWhatsApp(phone);
    return Array.isArray(results) ? results.find((r) => r?.exists) || null : null;
  } catch (e) {
    console.warn(failLabel, e?.message || e);
    return null;
  }
}

function pnFromLid(sock, lid) {
  try {
    const mapped = sock.signalRepository?.lidMapping?.getPNForLID?.(lid);
    if (!mapped) return null;
    const jid = typeof mapped === 'string' ? mapped : mapped?.jid || mapped?.pn || null;
    if (!jid) return null;
    const direct = phoneOf(jid);
    if (direct) return direct;
    const digits = normalizePhone(String(jid).split('@')[0]);
    return digits.length >= 8 && digits.length <= 15 ? digits : null;
  } catch {
    return null;
  }
}

async function signedMediaUrl(mediaPath) {
  if (!mediaPath) return null;
  try {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(mediaPath, STAFF_MEDIA_URL_TTL_SEC);
    if (error) throw error;
    return data?.signedUrl || null;
  } catch (e) {
    console.warn('staff media signed url failed', e?.message || e);
    return null;
  }
}

/** Resolve configured staff phones to PN / LID JIDs so later @lid-only messages still match. */
async function resolveStaffIdentities(sock) {
  if (!sock || !STAFF_PHONES.length) return;
  for (const phone of STAFF_PHONES) {
    const pnJid = `${phone}@s.whatsapp.net`;
    await rememberStaffJid(phone, pnJid);
    const mappedLid = lidFromMapping(sock, pnJid);
    if (mappedLid) await rememberStaffJid(phone, mappedLid);
    const lookup = await lookupOnWhatsApp(sock, phone, 'onWhatsApp(staff) failed');
    if (lookup?.jid) await rememberStaffJid(phone, lookup.jid);
    if (lookup?.lid) await rememberStaffJid(phone, normalizeLid(lookup.lid));
  }
  staffLookupDone = STAFF_PHONES.every((phone) =>
    (staffMapping.byPhone[phone] || []).some((jid) => String(jid).endsWith('@lid'))
  );
}

async function identifyStaffSender(sock, { fromMe, isGroup, senderPhone, chatJid, senderJid, jidCandidates }) {
  if (!STAFF_PHONES.length || fromMe || isGroup) return null;

  let resolvedPhone = senderPhone;
  if (!resolvedPhone) {
    for (const jid of staffJidCandidates([senderJid, chatJid, ...(jidCandidates || [])])) {
      if (String(jid).endsWith('@lid')) {
        resolvedPhone = pnFromLid(sock, jid);
        if (resolvedPhone) break;
      }
    }
  }

  const identity = {
    fromMe,
    isGroup,
    senderPhone,
    chatJid,
    senderJid,
    resolvedPhone,
    staffPhones: STAFF_PHONES,
    staffMapping,
  };
  let phone = staffPhoneFromIdentity(identity);
  if (phone) return phone;

  const lidOnly = !senderPhone && [chatJid, senderJid, ...(jidCandidates || [])].some((jid) => String(jid || '').includes('@lid'));
  if (lidOnly && !staffLookupDone && Date.now() - staffLookupAt > STAFF_LOOKUP_COOLDOWN_MS) {
    staffLookupAt = Date.now();
    await resolveStaffIdentities(sock);
    phone = staffPhoneFromIdentity({ ...identity, staffMapping });
  }
  return phone;
}

/** Candidate JIDs for Mor, in preference order (learned chat / LID / PN). */
async function listForwardTargets(sock) {
  // Prefer JIDs learned when Mor already wrote to the business WhatsApp
  const lookup = await lookupOnWhatsApp(sock, FORWARD_PHONE, 'onWhatsApp(FORWARD_TO) failed');
  return collectTargets({
    learned: [...managerJids],
    mappedLid: lidFromMapping(sock),
    lookup,
    pnJid: FORWARD_JID,
    extra: [resolvedForwardJid],
  });
}

/** LID / phone fallback for an explicit recipient. Does not include Mor's learned JIDs. */
async function listPhoneTargets(sock, phone) {
  const pnJid = `${phone}@s.whatsapp.net`;
  const lookup = await lookupOnWhatsApp(sock, phone, 'onWhatsApp failed');
  return collectTargets({
    mappedLid: lidFromMapping(sock, pnJid),
    lookup,
    pnJid,
  });
}

async function resolveForwardJid(sock) {
  const targets = await listForwardTargets(sock);
  resolvedForwardJid = targets[0] || FORWARD_JID;
  return resolvedForwardJid;
}

/** Try each candidate JID until WhatsApp accepts the send (PN often returns bad-request; LID works). */
async function sendTrying(sock, targets, content, { remember = false } = {}) {
  const result = await sendFirstAccepted(targets, (jid) => sock.sendMessage(jid, content), (jid, error) => {
    console.warn(remember ? 'sendToManager failed for' : 'send failed for', jid, error?.message || error);
  });
  if (remember) {
    resolvedForwardJid = result.jid;
    await rememberManagerJid(result.jid);
  }
  return result;
}

async function sendToManager(sock, content) {
  const targets = await listForwardTargets(sock);
  const { sent } = await sendTrying(sock, targets, content, { remember: true });
  return sent;
}

async function deliverNotification(sock, message, to) {
  const plan = deliveryMode(to, {
    forwardPhone: FORWARD_PHONE,
    forwardJid: FORWARD_JID,
    managerJids: [...managerJids],
    resolvedForwardJid,
  });
  if (plan.error) throw Object.assign(new Error(plan.error), { code: plan.error });

  const content = { text: message };
  if (plan.mode === 'manager') {
    await sendToManager(sock, content);
    return { jid: resolvedForwardJid };
  }
  const targets = plan.mode === 'direct' ? [plan.jid] : await listPhoneTargets(sock, plan.phone);
  return sendTrying(sock, targets, content, { remember: false });
}

async function handleMessage(sock, msg, upsertType) {
  const key = msg.key;
  if (!key?.id || !key.remoteJid) return;
  if (isBroadcastOrNewsletterJid(key.remoteJid) || isBroadcastOrNewsletterJid(key.remoteJidAlt)) return;

  const parsed = parse(msg.message);
  if (!parsed) {
    // Ciphertext stubs and other no-content copies must not claim this id.
    // A later readable upsert/update with the same id still has to be handled.
    const keys = messageContentKeys(msg.message);
    noteEvent(isUndecryptableStub(msg) ? 'ignored_undecryptable' : 'ignored_unparsed', {
      upsertType,
      chat: key.remoteJid?.slice?.(0, 24),
    });
    console.log(
      'ignored unparsed message',
      upsertType,
      String(key.remoteJid || '').slice(0, 32),
      msg.messageStubType || '',
      keys.raw.join(',') || 'no-content',
      keys.inner.join(',')
    );
    return;
  }

  const quotedId = quotedStanzaId(msg.message);

  const chatJid = key.remoteJid;
  const isGroup = isGroupInbound({ ...key, chatJid });
  const fromMe = !!key.fromMe;
  const jidCandidates = fromMe
    ? [sock.user?.id]
    : isGroup
      ? [key.participantAlt, key.participantPn, key.participant, key.participantLid]
      : [key.remoteJidAlt, key.senderPn, key.senderLid, chatJid];
  // Prefer phone JIDs; fall back to LID (@lid) which WhatsApp uses more now
  const senderJid =
    jidCandidates.find((jid) => jid?.endsWith('@s.whatsapp.net')) ||
    jidCandidates.find((jid) => jid?.endsWith('@lid')) ||
    jidCandidates.at(-1);
  const senderPhone = phoneOf(senderJid) || phoneOf(key.remoteJidAlt) || phoneOf(key.senderPn) || null;
  const senderName = msg.pushName || null;

  noteEvent('inbound', {
    upsertType,
    fromMe,
    isGroup,
    chat: String(chatJid).slice(0, 32),
    senderPhone: senderPhone || null,
    type: parsed.type,
  });

  const waTimestamp = new Date(Number(String(msg.messageTimestamp)) * 1000).toISOString();

  const { data: inserted, error } = await supabase
    .from(TABLE)
    .upsert(
      {
        wa_message_id: key.id,
        chat_jid: chatJid,
        is_group: isGroup,
        from_me: fromMe,
        sender_jid: senderJid || null,
        sender_phone: senderPhone,
        sender_name: senderName,
        message_type: parsed.type,
        body: parsed.text || null,
        media_mime: parsed.media?.mime || null,
        wa_timestamp: waTimestamp,
      },
      { onConflict: 'wa_message_id', ignoreDuplicates: true }
    )
    .select('id, forwarded_at, forward_error, created_at, wa_timestamp');

  if (error) {
    noteEvent('db_error', { message: error.message.slice(0, 160) });
    throw new Error(`DB insert failed: ${error.message}`);
  }

  let rowId = inserted?.[0]?.id;
  let alreadyForwarded = !!inserted?.[0]?.forwarded_at;
  let rowForwardedAt = inserted?.[0]?.forwarded_at || null;
  let rowCreatedAt = inserted?.[0]?.created_at || null;
  let rowWaTimestamp = inserted?.[0]?.wa_timestamp || waTimestamp;
  const insertedNew = Boolean(inserted?.length);

  // Duplicate message id: still retry forward if the first attempt never succeeded
  if (!inserted?.length) {
    const { data: existing, error: existingError } = await supabase
      .from(TABLE)
      .select('id, forwarded_at, forward_error, created_at, wa_timestamp')
      .eq('wa_message_id', key.id)
      .maybeSingle();
    if (existingError) throw new Error(`DB lookup failed: ${existingError.message}`);
    if (!existing?.id || existing.forwarded_at) {
      noteEvent('duplicate_skip', { waId: key.id.slice(0, 12), hasForward: !!existing?.forwarded_at });
      return;
    }
    rowId = existing.id;
    alreadyForwarded = false;
    rowForwardedAt = existing.forwarded_at || null;
    rowCreatedAt = existing.created_at || null;
    rowWaTimestamp = existing.wa_timestamp || waTimestamp;
    noteEvent('duplicate_retry_forward', { waId: key.id.slice(0, 12), prevError: existing.forward_error?.slice?.(0, 80) });
  }

  if (alreadyForwarded) return;

  // Media: download once, keep in Storage, reuse for the forward
  let buffer = null;
  let mediaPath = null;
  if (parsed.media) {
    try {
      buffer = await downloadMediaMessage(
        messageWithUnwrappedContent(msg),
        'buffer',
        {},
        { logger, reuploadRequest: sock.updateMediaMessage }
      );
      const ext = (parsed.media.mime || 'application/octet-stream').split('/')[1]?.split(';')[0] || 'bin';
      const objectPath = `${(senderPhone || chatJid).replace(/[^\w.-]/g, '_')}/${key.id}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(objectPath, buffer, { contentType: parsed.media.mime, upsert: true });
      if (uploadError) throw uploadError;
      mediaPath = objectPath;
      await supabase.from(TABLE).update({ media_path: objectPath }).eq('id', rowId);
    } catch (e) {
      console.error('media download/upload failed', key.id, e?.message || e);
    }
  }

  // Live incoming messages only (skip history dumps / echoes from us).
  // Mor's messages to the business account arrive with from_me = false.
  if (fromMe) {
    noteEvent('skip_from_me', { upsertType });
    return;
  }
  if (upsertType !== 'notify' && upsertType !== 'append') {
    noteEvent('skip_upsert_type', { upsertType });
    return;
  }

  // Identify staff before the append-age gate. Decrypt retries and reconnects
  // often redeliver staff messages as `append` minutes or hours later.
  const staffPhone = await identifyStaffSender(sock, {
    fromMe,
    isGroup,
    senderPhone,
    chatJid,
    senderJid,
    jidCandidates,
  });
  const ageMs = messageAgeMs(msg.messageTimestamp);
  const forwardDecision = inboundForwardDecision({
    upsertType,
    messageTimestamp: msg.messageTimestamp,
    fromMe,
    isStaff: Boolean(staffPhone),
  });
  if (!forwardDecision.forward) {
    noteEvent(forwardDecision.reason, {
      ageSec: ageMs == null ? null : Math.round(ageMs / 1000),
      staff: Boolean(staffPhone),
    });
    return;
  }

  // Messages from the manager himself → commands, never forwarded back to him.
  // Same identity as FashionAI forwarding (phone / learned JID / known LID / quoted forward).
  const targetChat = isGroup ? null : await findForwardedChat(quotedId);
  const morIdentity = {
    fromMe,
    isGroup,
    senderPhone,
    chatJid,
    senderJid,
    forwardPhone: FORWARD_PHONE,
    managerJids,
    quotedForwardChat: targetChat,
  };
  const isManager = isMorInbound(morIdentity);
  if (isManager) {
    await rememberManagerJid(chatJid);
    if (senderJid) await rememberManagerJid(senderJid);
    noteEvent('manager_message', { senderPhone });

    if (parsed.text) {
      try {
        await handleManagerCommand(sock, chatJid, targetChat, parsed.text);
      } catch (e) {
        console.error('manager command failed', key.id, e?.message || e);
      }
    }
    // One POST for FashionAI or the Klumit bot. Do not also call postFashionAiCommand.
    // תגיב has already run and is not posted. Customers never enter this branch.
    try {
      const result = await dispatchMorWhatsAppWebhook({
        fresh: Boolean(inserted?.length),
        seenIds: morWebhookIds,
        identity: morIdentity,
        body: parsed.text || '',
        messageId: key.id,
        chatJid,
        senderPhone,
        senderName,
        timestamp: waTimestamp,
        env: process.env,
      });
      if (result.target) noteEvent('mor_webhook', { target: result.target, sent: !!result.sent });
    } catch (e) {
      console.error('mor webhook failed', e?.name || 'error');
    }
    return;
  }

  // Staff inventory updates → Klumit bot only. Never learned as manager, never forwarded to Mor,
  // and never run through תגיב / FashionAI.
  if (staffPhone) {
    await rememberStaffIdentity(staffPhone, [chatJid, senderJid, ...jidCandidates]);
    noteEvent('staff_message', {
      senderPhone: staffPhone,
      type: parsed.type,
      catchup: forwardDecision.reason === 'staff_catchup',
    });
    try {
      const mediaUrl = mediaPath ? await signedMediaUrl(mediaPath) : null;
      // `forwarded_at` is the persisted marker. A late append whose first copy
      // was saved but never posted must still fire once; a restart must not
      // post again after `forwarded_at` is set.
      const shouldPost = staffWebhookShouldPost({
        inserted: insertedNew,
        forwardedAt: rowForwardedAt,
        createdAt: rowCreatedAt,
        waTimestamp: rowWaTimestamp,
        decisionReason: forwardDecision.reason,
      });
      const result = await dispatchStaffWhatsAppWebhook({
        fresh: shouldPost,
        seenIds: staffWebhookIds,
        identity: {
          fromMe,
          isGroup,
          senderPhone: staffPhone,
          chatJid,
          senderJid,
          staffPhones: STAFF_PHONES,
          staffMapping,
        },
        body: parsed.text || '',
        messageId: key.id,
        chatJid,
        senderPhone: staffPhone,
        senderName,
        senderJid: senderJid || chatJid,
        timestamp: waTimestamp,
        hasMedia: Boolean(parsed.media),
        mediaPath,
        mediaUrl,
        mediaMime: parsed.media?.mime || null,
        messageType: parsed.type,
        env: process.env,
      });
      if (result.sent) {
        await supabase
          .from(TABLE)
          .update({
            forwarded_at: new Date().toISOString(),
            forward_error: null,
          })
          .eq('id', rowId);
      } else if (result.reason && result.reason !== 'not_routed' && result.reason !== 'unconfigured' && result.reason !== 'duplicate') {
        await supabase
          .from(TABLE)
          .update({ forward_error: String(result.reason).slice(0, 500) })
          .eq('id', rowId);
      }
      noteEvent('staff_webhook', { sent: !!result.sent, reason: result.reason || null });
      console.log('staff webhook', result.sent ? 'sent' : result.reason || 'skipped', staffPhone, parsed.type);
    } catch (e) {
      console.error('staff webhook failed', e?.name || 'error');
    }
    return;
  }

  // Group / broadcast / newsletter chats are never forwarded to Mor.
  // 1:1 customer DMs still are, including media and captions.
  if (
    isGroup ||
    !shouldForwardCustomerToManager({
      key: { ...key, chatJid },
      fromMe,
      isStaff: Boolean(staffPhone),
      isManager,
    })
  ) {
    noteEvent('skip_group_forward', {
      chat: String(chatJid).slice(0, 32),
      upsertType,
      type: parsed.type,
    });
    return;
  }

  // Customer message → forward to manager, remember which forwarded message maps to this chat
  const forwardIds = [];
  try {
    const label = TYPE_LABEL[parsed.type];
    const header = [
      '📩 הודעה חדשה בוואטסאפ העסקי',
      `👤 ${senderName || 'ללא שם'}${senderPhone ? ` · +${senderPhone}` : ''}`,
      label,
      parsed.text,
      '',
      'להשיב ללקוח: Reply על ההודעה ← "תגיב ..."',
    ]
      .filter((line) => line !== undefined && line !== null && line !== '')
      .join('\n');

    const sentHeader = await sendToManager(sock, { text: header });
    if (sentHeader?.key?.id) forwardIds.push(sentHeader.key.id);
    const toJid = resolvedForwardJid;

    if (buffer && parsed.media) {
      const { kind, mime, fileName, ptt } = parsed.media;
      let content;
      if (kind === 'image') content = { image: buffer };
      else if (kind === 'video') content = { video: buffer };
      else if (kind === 'audio') content = { audio: buffer, mimetype: mime, ptt };
      else if (kind === 'sticker') content = { sticker: buffer };
      else content = { document: buffer, mimetype: mime, fileName };
      const sentMedia = await sendToManager(sock, content);
      if (sentMedia?.key?.id) forwardIds.push(sentMedia.key.id);
    }

    await supabase
      .from(TABLE)
      .update({
        forwarded_at: new Date().toISOString(),
        forward_message_ids: forwardIds,
        forward_error: null,
      })
      .eq('id', rowId);
    noteEvent('forwarded', { to: toJid, waId: key.id.slice(0, 12) });
    console.log('forwarded', key.id, '→', toJid);
  } catch (e) {
    console.error('forward failed', key.id, e?.message || e);
    noteEvent('forward_failed', { message: String(e?.message || e).slice(0, 160) });
    await supabase
      .from(TABLE)
      .update({ forward_error: String(e?.message || e).slice(0, 500), forward_message_ids: forwardIds })
      .eq('id', rowId);
  }

  // Personal coupon only when this customer asked. Groups never reach here.
  if (parsed.text?.trim()) {
    const ts = Number(String(msg.messageTimestamp)) * 1000;
    try {
      const coupon = await handlePersonalCouponMessage({
        chatJid,
        senderPhone,
        senderName,
        text: parsed.text,
        messageAt: Number.isFinite(ts) && ts > 0 ? new Date(ts) : new Date(),
        store: couponStore,
        shopify: couponShopify,
        sendToCustomer: (body) => sock.sendMessage(chatJid, { text: body }),
        notifyManager: (body) => sendToManager(sock, { text: body }),
      });
      if (coupon?.action && coupon.action !== 'ignore') {
        noteEvent('coupon', { action: coupon.action });
      }
    } catch (e) {
      console.error('coupon flow failed', key.id, e?.message || e);
      noteEvent('coupon_failed', { message: String(e?.message || e).slice(0, 160) });
    }
  }
}

// ---------------------------------------------------------------------------
// WhatsApp connection
// ---------------------------------------------------------------------------

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger,
    browser: Browsers.macOS('Klumit Bridge'),
    markOnlineOnConnect: false, // keep push notifications on the physical phone
    syncFullHistory: false,
  });

  liveSock = sock;
  sock.ev.on('creds.update', (creds) => {
    if (sessionWritesPaused) return;
    return saveCreds(creds);
  });

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      currentQr = qr;
      if (status !== 'waiting_for_pair') status = 'waiting_for_scan';
      // Pairing codes expire fast; refresh when first QR arrives or when the cached code is stale
      if (DEFAULT_PAIRING_PHONE && !sock.authState.creds.registered) {
        const needCode = !pairingRequestedForSession || pairingCodeAgeMs() > PAIRING_TTL_MS;
        if (needCode && !pairingInFlight) {
          pairingRequestedForSession = true;
          ensurePairingCode(sock, DEFAULT_PAIRING_PHONE, { force: pairingCodeAgeMs() > PAIRING_TTL_MS }).catch(() => {
            pairingRequestedForSession = false;
          });
        }
      }
    }
    if (connection === 'open') {
      activeSock = sock;
      liveSock = sock;
      currentQr = null;
      clearPairingState();
      status = 'connected';
      staffLookupDone = false;
      staffLookupAt = 0;
      console.log('WhatsApp connected as', sock.user?.id);
      resolveForwardJid(sock)
        .then((jid) => console.log('forward target resolved', jid))
        .catch((e) => console.warn('forward resolve failed', e?.message || e));
      resolveStaffIdentities(sock).catch((e) => console.warn('staff resolve failed', e?.message || e));
    }
    if (connection === 'close') {
      if (activeSock === sock) activeSock = null;
      if (liveSock === sock) liveSock = null;
      status = 'disconnected';
      const code = lastDisconnect?.error?.output?.statusCode;
      console.warn('WhatsApp connection closed, code:', code);
      // Session reset closes the socket on purpose. Do not treat that as logout
      // and do not reconnect until the process exits or the reset finishes.
      if (sessionResetInProgress) return;
      if (code === DisconnectReason.loggedOut) {
        clearPairingState();
        await rm(AUTH_DIR, { recursive: true, force: true }); // force a fresh QR / pairing
      }
      setTimeout(() => start().catch((e) => console.error('restart failed', e)), 3000);
    }
  });

  const flushBufferedEvents = () => {
    try {
      if (sock.ev?.isBuffering?.()) sock.ev.flush();
    } catch (e) {
      console.warn('event buffer flush failed', e?.message || e);
    }
  };

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    flushBufferedEvents();
    console.log('messages.upsert', type || 'unknown', Array.isArray(messages) ? messages.length : 0);
    for (const msg of messages || []) {
      handleMessage(sock, msg, type).catch((e) => console.error('handleMessage error', e?.message || e));
    }
  });

  // Placeholder resends and edits can arrive as updates after an empty upsert.
  sock.ev.on('messages.update', (updates) => {
    flushBufferedEvents();
    for (const entry of updates || []) {
      if (!entry?.update?.message || !entry.key?.id) continue;
      handleMessage(
        sock,
        {
          key: entry.key,
          message: entry.update.message,
          messageTimestamp: entry.update.messageTimestamp || Math.floor(Date.now() / 1000),
          pushName: entry.update.pushName || null,
        },
        'notify'
      ).catch((e) => console.error('handleMessage error', e?.message || e));
    }
  });

  const bufferWatch = setInterval(flushBufferedEvents, 10_000);
  bufferWatch.unref?.();
  sock.ev.on('connection.update', ({ connection }) => {
    if (connection === 'open') flushBufferedEvents();
    if (connection === 'close') clearInterval(bufferWatch);
  });
}

/** Stop Baileys from rewriting session files while AUTH_DIR is being reset. */
async function closeSocketForSessionReset() {
  sessionResetInProgress = true;
  sessionWritesPaused = true;
  const sockets = [...new Set([activeSock, liveSock].filter(Boolean))];
  activeSock = null;
  liveSock = null;
  status = 'disconnected';
  for (const sock of sockets) {
    try {
      sock.ev?.removeAllListeners?.('creds.update');
    } catch {
      // socket may already be closed
    }
    try {
      sock.end?.(undefined);
    } catch {
      // ignore
    }
    try {
      sock.ws?.close?.();
    } catch {
      // ignore
    }
  }
}

// ---------------------------------------------------------------------------
// HTTP: health check + QR page (protected by ADMIN_KEY)
// ---------------------------------------------------------------------------

http
  .createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');

    // Site → manager notifications: POST /notify { text } with "Authorization: Bearer <ADMIN_KEY>"
    if (req.method === 'POST' && url.pathname === '/notify') {
      const json = (code, body) => {
        res.writeHead(code, { 'content-type': 'application/json' });
        res.end(JSON.stringify(body));
      };
      const auth = authorizeBearer(req.headers.authorization, ADMIN_KEY);
      if (auth === 'unconfigured') return json(503, { ok: false, reason: 'admin_token_not_configured' });
      if (auth !== 'ok') return json(401, { ok: false, reason: 'unauthorized' });
      if (!activeSock) return json(503, { ok: false, reason: 'whatsapp_not_connected' });
      try {
        const { text } = await readJson(req);
        if (typeof text !== 'string' || !text.trim()) return json(400, { ok: false, reason: 'missing_text' });
        await sendToManager(activeSock, { text: text.slice(0, 4000) });
        noteEvent('notify_sent', { to: resolvedForwardJid });
        return json(200, { ok: true, to: resolvedForwardJid });
      } catch (e) {
        console.error('notify failed', e?.message || e);
        noteEvent('notify_failed', { message: String(e?.message || e).slice(0, 160) });
        return json(500, { ok: false, reason: 'send_failed', detail: String(e?.message || e).slice(0, 160) });
      }
    }

    // Grok / other automations → WhatsApp: POST /admin/notify { message, to? }
    // Authorization: Bearer <ADMIN_API_TOKEN>, or Bearer <ADMIN_KEY> when ADMIN_API_TOKEN is unset.
    // Omitted `to` uses the same LID / learned-manager send path as customer forwards.
    if (url.pathname === '/admin/notify') {
      await handleAdminNotifyHttp(req, res, {
        token: adminNotifyToken(),
        isConnected: () => !!activeSock,
        deliver: async ({ message, to }) => {
          const { jid } = await deliverNotification(activeSock, message, to);
          return jid;
        },
        onSent: (jid) => noteEvent('admin_notify_sent', { to: jid }),
        onFailed: (detail) => {
          console.error('admin notify failed', detail);
          noteEvent('admin_notify_failed', { message: String(detail).slice(0, 160) });
        },
      });
      return;
    }

    // Poisoned Signal sessions survive restarts. Same bearer as POST /admin/notify.
    if (url.pathname === '/admin/reset-sessions') {
      await handleResetSessionsHttp(req, res, {
        token: adminNotifyToken(),
        authDir: AUTH_DIR,
        closeSocket: closeSocketForSessionReset,
        scheduleRestart: () => {
          setTimeout(() => process.exit(0), SESSION_RESET_FLUSH_MS);
        },
        onReset: (body) => {
          noteEvent('session_reset', {
            deletedCount: body.deletedCount,
            restarting: body.restarting,
          });
          console.log('session reset', body.deletedCount, 'files', body.restarting ? 'restarting' : 'kept running');
          if (!body.restarting) {
            sessionWritesPaused = false;
            sessionResetInProgress = false;
            start().catch((e) => console.error('restart after session reset failed', e));
          }
        },
        onFailed: (detail) => {
          console.error('session reset failed', detail);
          noteEvent('session_reset_failed', { message: String(detail).slice(0, 160) });
          sessionWritesPaused = false;
          sessionResetInProgress = false;
        },
      });
      return;
    }

    // Request / refresh 8-digit pairing code: GET /pair?key=ADMIN_KEY&phone=9725...
    // Browsers redirect back to /qr; add &format=json for API responses.
    if (url.pathname === '/pair') {
      const wantJson = url.searchParams.get('format') === 'json';
      const json = (code, body) => {
        res.writeHead(code, { 'content-type': 'application/json' });
        res.end(JSON.stringify(body));
      };
      const backToQr = () => {
        res.writeHead(302, { Location: `/qr?key=${encodeURIComponent(ADMIN_KEY)}` });
        res.end();
      };
      if (url.searchParams.get('key') !== ADMIN_KEY) {
        return wantJson ? json(401, { ok: false, reason: 'unauthorized' }) : void res.writeHead(401).end('unauthorized');
      }
      if (status === 'connected') return wantJson ? json(200, { ok: true, status: 'connected' }) : backToQr();
      if (!liveSock) {
        return wantJson ? json(503, { ok: false, reason: 'socket_not_ready', status }) : backToQr();
      }
      const phone = url.searchParams.get('phone') || DEFAULT_PAIRING_PHONE;
      try {
        const code = await ensurePairingCode(liveSock, phone, { force: url.searchParams.get('force') === '1' });
        return wantJson
          ? json(200, { ok: true, status, pairingCode: code, phone: normalizePhone(phone) })
          : backToQr();
      } catch (e) {
        return wantJson
          ? json(502, { ok: false, reason: pairingError || String(e?.message || e), status })
          : backToQr();
      }
    }

    if (url.pathname === '/qr') {
      if (url.searchParams.get('key') !== ADMIN_KEY) {
        res.writeHead(401).end('unauthorized');
        return;
      }
      let body;
      if (status === 'connected') {
        body = '<h2>✅ מחובר לוואטסאפ</h2>';
      } else {
        // Auto-refresh expired pairing codes so the page never shows a dead code
        if (
          liveSock &&
          DEFAULT_PAIRING_PHONE &&
          !liveSock.authState?.creds?.registered &&
          pairingCode &&
          pairingCodeAgeMs() > PAIRING_TTL_MS &&
          !pairingInFlight
        ) {
          ensurePairingCode(liveSock, DEFAULT_PAIRING_PHONE, { force: true }).catch(() => {});
        }

        const parts = [`<h2>סטטוס: ${status}</h2>`];
        const ageSec = pairingCode ? Math.round(pairingCodeAgeMs() / 1000) : null;
        const codeExpired = pairingCode && pairingCodeAgeMs() > PAIRING_TTL_MS;
        if (pairingCode && !codeExpired) {
          const pretty = formatPairingCode(pairingCode);
          const left = Math.max(0, Math.ceil((PAIRING_TTL_MS - pairingCodeAgeMs()) / 1000));
          parts.push(
            '<h2>קישור עם מספר טלפון</h2>',
            '<p>וואטסאפ ← מכשירים מקושרים ← קישור מכשיר ← <b>Link with phone number instead</b></p>',
            '<p style="color:#b00020;font-weight:600">הזיני מיד — הקוד פג תוקף תוך כ־דקה</p>',
            `<p style="font-size:42px;letter-spacing:0.2em;font-weight:700;margin:24px 0">${pretty}</p>`,
            `<p style="opacity:0.7">נותרו ~${left} שנ׳ · גיל הקוד ${ageSec} שנ׳</p>`,
            `<p style="opacity:0.7">חייבים להזין מהטלפון של +${DEFAULT_PAIRING_PHONE || '—'}</p>`,
            `<p><a href="/pair?key=${encodeURIComponent(ADMIN_KEY)}&force=1">רענון קוד</a></p>`
          );
        } else if (pairingCode && codeExpired) {
          parts.push('<p>הקוד פג תוקף — מייצר קוד חדש…</p>');
          parts.push(
            `<p><a href="/pair?key=${encodeURIComponent(ADMIN_KEY)}&force=1">בקש קוד חדש עכשיו</a></p>`
          );
        } else if (pairingError) {
          parts.push(`<p style="color:#b00020">שגיאת pairing: ${pairingError}</p>`);
          parts.push(
            `<p><a href="/pair?key=${encodeURIComponent(ADMIN_KEY)}&force=1">נסה שוב לייצר קוד</a></p>`
          );
        } else if (DEFAULT_PAIRING_PHONE) {
          parts.push('<p>מייצר קוד קישור…</p>');
          parts.push(
            `<p><a href="/pair?key=${encodeURIComponent(ADMIN_KEY)}&force=1">בקש קוד עכשיו</a></p>`
          );
        }
        if (currentQr) {
          parts.push(
            '<hr style="margin:32px auto;max-width:280px;border:none;border-top:1px solid #ddd" />',
            '<h3>או סריקת QR</h3>',
            `<img src="${await QRCode.toDataURL(currentQr, { width: 320 })}" />`
          );
        } else if (!pairingCode) {
          parts.push('<p>ממתין לחיבור מ־WhatsApp…</p>');
        }
        body = parts.join('');
      }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="3"><title>Klumit WhatsApp</title></head><body style="font-family:sans-serif;text-align:center;padding:24px">${body}</body></html>`);
      return;
    }

    // Recent DB rows + forward errors (admin): GET /recent?key=ADMIN_KEY
    if (url.pathname === '/recent') {
      if (url.searchParams.get('key') !== ADMIN_KEY) {
        res.writeHead(401).end('unauthorized');
        return;
      }
      const { data, error } = await supabase
        .from(TABLE)
        .select(
          'id, wa_message_id, chat_jid, from_me, sender_phone, sender_name, message_type, body, forwarded_at, forward_error, wa_timestamp, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(20);
      res.writeHead(error ? 500 : 200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(error ? { ok: false, error: error.message } : { ok: true, forwardTo: FORWARD_PHONE, resolvedForwardJid, rows: data }));
      return;
    }

    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        status,
        hasPairingCode: !!pairingCode,
        forwardTo: FORWARD_PHONE,
        resolvedForwardJid,
        lastEvent,
      })
    );
  })
  .listen(Number(PORT), () => console.log(`bridge listening on :${PORT}`));

Promise.all([loadManagerJids(), loadStaffJids()])
  .then(start)
  .catch((e) => {
    console.error('fatal', e);
    process.exit(1);
  });
