import { createHash, timingSafeEqual } from 'node:crypto';

/** WhatsApp text cap used by the existing /notify route. */
export const MESSAGE_MAX = 4000;

const JID_RE = /^(\d{1,24})(?::\d{1,3})?@(s\.whatsapp\.net|lid|g\.us)$/;

/**
 * Bearer check for admin routes.
 * Hashes both sides so a length mismatch cannot skip the constant-time compare.
 * @returns {'ok' | 'unconfigured' | 'unauthorized'}
 */
export function authorizeBearer(authorization, token) {
  if (typeof token !== 'string' || token.length === 0) return 'unconfigured';
  return safeEqual(authorization, `Bearer ${token}`) ? 'ok' : 'unauthorized';
}

export function safeEqual(left, right) {
  const a = createHash('sha256').update(String(left ?? ''), 'utf8').digest();
  const b = createHash('sha256').update(String(right ?? ''), 'utf8').digest();
  return timingSafeEqual(a, b);
}

/**
 * Token for POST /admin/notify.
 * A non-empty ADMIN_API_TOKEN is dedicated to this route; otherwise reuse ADMIN_KEY.
 */
export function resolveNotifyToken(adminApiToken, adminKey) {
  const dedicated = typeof adminApiToken === 'string' ? adminApiToken.trim() : '';
  if (dedicated) return dedicated;
  return typeof adminKey === 'string' ? adminKey : '';
}

export function normalizePhone(input) {
  let d = String(input || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = `972${d.slice(1)}`;
  return d;
}

export function normalizeLid(value) {
  if (value === undefined || value === null || value === '') return null;
  const s = String(value);
  return s.endsWith('@lid') ? s : `${s}@lid`;
}

/** null when `to` is present but not a phone or a WhatsApp JID. `{ type: 'default' }` when omitted. */
export function classifyRecipient(to) {
  if (to === undefined || to === null) return { type: 'default' };
  const raw = String(to).trim();
  if (!raw) return { type: 'default' };
  if (raw.includes('@')) {
    const match = raw.match(JID_RE);
    if (!match) return null;
    const id = match[1];
    const server = match[2];
    if (server === 's.whatsapp.net' && (id.length < 8 || id.length > 15)) return null;
    return {
      type: 'jid',
      jid: raw,
      phone: server === 's.whatsapp.net' ? id : null,
    };
  }
  const phone = normalizePhone(raw);
  if (phone.length < 8 || phone.length > 15) return null;
  return { type: 'phone', phone };
}

/**
 * Where an admin notification should go.
 * `manager` uses the learned-JID / LID / phone fallback. Other phones do not join that learned set.
 */
export function deliveryMode(to, ctx) {
  const classified = classifyRecipient(to);
  if (!classified) return { error: 'invalid_to' };
  if (classified.type === 'default') return { mode: 'manager' };

  const managerJids = ctx.managerJids || [];
  const isManagerJid = (jid) =>
    jid === ctx.forwardJid || jid === ctx.resolvedForwardJid || managerJids.includes(jid);

  if (classified.type === 'phone') {
    if (ctx.forwardPhone && classified.phone === ctx.forwardPhone) return { mode: 'manager' };
    return { mode: 'phone', phone: classified.phone };
  }

  if (isManagerJid(classified.jid)) return { mode: 'manager' };
  if (classified.phone && ctx.forwardPhone && classified.phone === ctx.forwardPhone) return { mode: 'manager' };
  if (classified.phone) return { mode: 'phone', phone: classified.phone };
  return { mode: 'direct', jid: classified.jid };
}

/** Learned JIDs, then LID, then phone JID. Duplicates are dropped. */
export function collectTargets({ learned = [], mappedLid = null, lookup = null, pnJid = null, extra = [] } = {}) {
  const targets = [];
  const add = (jid) => {
    if (jid && !targets.includes(jid)) targets.push(jid);
  };
  for (const jid of learned) add(jid);
  add(mappedLid);
  if (lookup?.lid) add(normalizeLid(lookup.lid));
  if (lookup?.jid) add(lookup.jid);
  add(pnJid);
  for (const jid of extra) add(jid);
  return targets;
}

/** Try each JID until send() resolves. Empty list throws no_forward_targets. */
export async function sendFirstAccepted(targets, send, onError) {
  if (!targets.length) {
    const error = new Error('no_forward_targets');
    error.code = 'no_targets';
    throw error;
  }
  let lastError = null;
  for (const jid of targets) {
    try {
      const sent = await send(jid);
      return { jid, sent };
    } catch (error) {
      lastError = error;
      onError?.(jid, error);
    }
  }
  throw lastError || new Error('send_exhausted');
}

export function parseAdminNotifyBody(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { error: 'invalid_json' };
  const message = value.message;
  if (typeof message !== 'string' || !message.trim()) return { error: 'missing_message' };
  const text = message.trim().slice(0, MESSAGE_MAX);
  if (value.to === undefined || value.to === null) return { message: text, to: null };
  if (typeof value.to !== 'string') return { error: 'invalid_to' };
  const to = value.to.trim();
  if (!to) return { message: text, to: null };
  if (!classifyRecipient(to)) return { error: 'invalid_to' };
  return { message: text, to };
}

export async function readJson(req, limit = 20_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('payload too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

export function readFailure(error) {
  const tooLarge = String(error?.message || error).includes('too large');
  return tooLarge
    ? { status: 413, body: { ok: false, reason: 'payload_too_large' } }
    : { status: 400, body: { ok: false, reason: 'invalid_json' } };
}

export async function evaluateAdminNotify({ authorization, token, connected, body, send }) {
  const auth = authorizeBearer(authorization, token);
  if (auth === 'unconfigured') return { status: 503, body: { ok: false, reason: 'admin_token_not_configured' } };
  if (auth !== 'ok') return { status: 401, body: { ok: false, reason: 'unauthorized' } };
  if (!connected) return { status: 503, body: { ok: false, reason: 'whatsapp_not_connected' } };

  const parsed = parseAdminNotifyBody(body);
  if (parsed.error) return { status: 400, body: { ok: false, reason: parsed.error } };

  try {
    const to = await send({ message: parsed.message, to: parsed.to });
    if (typeof to !== 'string' || !to) {
      return { status: 500, body: { ok: false, reason: 'send_failed', detail: 'missing_destination' } };
    }
    return { status: 200, body: { ok: true, to } };
  } catch (error) {
    if (error?.code === 'invalid_to') return { status: 400, body: { ok: false, reason: 'invalid_to' } };
    return {
      status: 500,
      body: { ok: false, reason: 'send_failed', detail: String(error?.message || error).slice(0, 160) },
    };
  }
}

function writeJson(res, status, body, headers = {}) {
  res.writeHead(status, { 'content-type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
}

/** POST /admin/notify. Auth is checked before the body is read. */
export async function handleAdminNotifyHttp(req, res, deps) {
  try {
    if (req.method !== 'POST') {
      return writeJson(res, 405, { ok: false, reason: 'method_not_allowed' }, { Allow: 'POST' });
    }

    const auth = authorizeBearer(req.headers.authorization, deps.token);
    if (auth === 'unconfigured') return writeJson(res, 503, { ok: false, reason: 'admin_token_not_configured' });
    if (auth !== 'ok') return writeJson(res, 401, { ok: false, reason: 'unauthorized' });
    if (!deps.isConnected()) return writeJson(res, 503, { ok: false, reason: 'whatsapp_not_connected' });

    let payload;
    try {
      payload = await readJson(req);
    } catch (error) {
      const fail = readFailure(error);
      return writeJson(res, fail.status, fail.body);
    }

    const result = await evaluateAdminNotify({
      authorization: req.headers.authorization,
      token: deps.token,
      connected: true,
      body: payload,
      send: deps.deliver,
    });

    if (result.status === 200) deps.onSent?.(result.body.to);
    if (result.status >= 500) deps.onFailed?.(result.body.detail || result.body.reason);
    return writeJson(res, result.status, result.body);
  } catch (error) {
    console.error('admin notify failed', error?.message || error);
    if (!res.writableEnded) {
      writeJson(res, 500, {
        ok: false,
        reason: 'send_failed',
        detail: String(error?.message || error).slice(0, 160),
      });
    }
  }
}
