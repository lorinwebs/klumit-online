/**
 * Personal WhatsApp coupons for Klumit.
 *
 * A code is created only after the customer asks for a discount (Hebrew or
 * English). It is never sent to every new chat.
 *
 * 30% hard cap
 * ------------
 * The issued percentage is never above 0.30. Every code is created with
 * `combinesWith` all false (order, product, and shipping). Shopify stacks two
 * discounts only when both of them allow the other's class, so this code does
 * not add on top of an automatic discount. At checkout the customer gets the
 * code or the automatic discount, not both. A 20% site-wide sale plus this
 * code is therefore 30% total, not 50%.
 *
 * If an active site-wide automatic percentage discount is itself set to
 * combine with order or product discounts, non-combination on our code is
 * not the only guard. The code percentage is also lowered so an additive
 * stack stays at or under 30%, which is stricter than Shopify's multiplicative
 * stack (20% + 10% = 30% additive; 1 - 0.8 * 0.9 = 28% multiplicative):
 *
 *   code = max(0, 0.30 - automaticSiteWidePercent)
 *
 * A remainder of 0 means no code is created. Automatic discounts that do not
 * combine (the store's usual sale) leave the code at 30%, so the public code
 * stays `<NAME>-KLUMIT-30`. If the automatic-discount query is unavailable,
 * the code is still 30% and non-combining, so it cannot push the total over 30%.
 *
 * Coupon codes are uppercase English ASCII only: LORIN-KLUMIT-30, never
 * לורין-קלומית-30 or a mix of the two. A Hebrew contact name is transliterated.
 * The WhatsApp greeting still uses the name as written (היי לורין,).
 *
 * COUPON_CAMPAIGN_MAX_ISSUED is a soft target for Mor's running count
 * (3/10, 8/10, 11/10). Issuing does not stop there. When the count hits
 * COUPON_CAMPAIGN_ALERT_AT (default 8), Mor gets one note asking whether to
 * raise the target. Coupons stop at the target only when
 * COUPON_CAMPAIGN_HARD_STOP=true. That flag defaults to false.
 *
 * Customer replies are written as צוות קלומית and must never contain "בוט".
 * Manager notifications are separate and always start with "גרוק בוט:".
 */

import { englishCouponToken } from './hebrew-name.mjs';

export { englishCouponToken };

export const MAX_TOTAL_DISCOUNT = 0.3;
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export const NAME_WAIT_MS = 24 * 60 * 60 * 1000;
export const STORE_URL = 'https://www.klumit-online.co.il';
export const MANAGER_PREFIX = 'גרוק בוט:';

export const NON_COMBINING = Object.freeze({
  orderDiscounts: false,
  productDiscounts: false,
  shippingDiscounts: false,
});

const DISCOUNT_INTENT = [
  /הנח[הות]/,
  /קופון/,
  /קוד\s*הנחה/,
  /מבצע/,
  /להוריד\s+ב?מחיר/,
  /הורדה\s+במחיר/,
  /מחיר\s+יותר\s+טוב/,
  /מחיר\s+טוב\s+יותר/,
  /\bbetter\s+price\b/i,
  /\bdiscounts?\b/i,
  /\bcoupons?\b/i,
  /\bpromos?\b/i,
  /\bpromo(?:tion|tional)?(?:\s+codes?)?\b/i,
  /\b%\s*off\b/i,
];

const NAME_INTRO =
  /^(?:אני|שמי|קוראים לי|השם שלי|name is|my name is|i am|i'm|im)\s+(.+)$/i;

const NOT_A_NAME =
  /^(?:מה|מי|איפה|איך|למה|מתי|כמה|יש|אפשר|בבקשה|תודה|היי|הי|שלום|כן|לא|ok|okay|hi|hello|hey|thanks|thank|yes|no)$/i;

/** True only when the customer is asking for a discount, coupon, or better price. */
export function isDiscountRequest(text) {
  const value = String(text || '').trim();
  if (!value) return false;
  return DISCOUNT_INTENT.some((pattern) => pattern.test(value));
}

const ENGLISH_CODE = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

/** Keep Hebrew and Latin letters and digits. Collapse whitespace to a single hyphen. */
export function sanitizeCouponName(raw) {
  const stripped = String(raw || '').replace(/[\u0591-\u05C7]/g, '');
  const collapsed = stripped.trim().replace(/\s+/g, '-');
  const cleaned = collapsed.replace(/[^\p{Script=Hebrew}\p{Script=Latin}0-9-]/gu, '');
  const name = cleaned.replace(/-+/g, '-').replace(/^-|-$/g, '');
  if (!name || !/[\p{Script=Hebrew}\p{Script=Latin}]/u.test(name)) return null;
  // Customer replies are written as the store. This word is reserved for Mor's notes.
  if (name.includes('בוט')) return null;
  return name.slice(0, 40);
}

/** First name from a WhatsApp push name or from the customer's own reply. */
export function extractCouponName(raw) {
  let text = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!text) return null;
  const intro = text.match(NAME_INTRO);
  if (intro) text = intro[1].trim();
  const first = text.split(' ')[0] || '';
  if (!intro && NOT_A_NAME.test(first)) return null;
  return sanitizeCouponName(first);
}

export function messageLooksLikeName(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed || trimmed.length > 40) return false;
  if (/[?？!]/.test(trimmed)) return false;
  if (isDiscountRequest(trimmed)) return false;
  if (trimmed.split(/\s+/).length > 4) return false;
  return Boolean(extractCouponName(trimmed));
}

/** `<ENGLISH-NAME>-KLUMIT-<percent>`, or null when the name has no usable letter. */
export function buildCouponCode(name, percentage) {
  const display = extractCouponName(name);
  if (!display) return null;
  const token = englishCouponToken(display);
  if (!token) return null;
  const code = `${token}-KLUMIT-${shownPercent(percentage)}`;
  if (!ENGLISH_CODE.test(code)) return null;
  return code;
}

/** Hundredths of a percent, so 30% is 3000 and 20% is 2000. */
function toBasisPoints(rate) {
  const n = Number(rate);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.round(n * 10000));
}

/**
 * Additive remainder under the 30% cap, floored to a whole percent so the
 * code suffix matches the rate. 0.20 → 0.10. 0 → 0.30. 0.30 or more → 0.
 * Whole percents avoid binary dust (0.1 + 0.2) pushing the total over 30.
 */
export function stackedCodePercentage(automaticPercent) {
  const remainderBps = Math.round(MAX_TOTAL_DISCOUNT * 10000) - toBasisPoints(automaticPercent);
  if (remainderBps <= 0) return 0;
  const shown = Math.min(30, Math.floor(remainderBps / 100));
  return shown / 100;
}

export function shownPercent(percentage) {
  const shown = Math.round(Number(percentage) * 100);
  if (!Number.isFinite(shown)) return 0;
  return Math.min(30, Math.max(0, shown));
}

/**
 * Decide the Shopify percentage and the non-combining flags.
 * `effectiveTotal` is what the customer pays off if the code is used.
 * In `non-combining` mode that is the code itself (the automatic discount is
 * replaced). In `reduced-for-stack` mode it is code + automatic, and that sum
 * is at most 0.30.
 */
export function resolveCouponPercentage(automaticDiscounts) {
  const siteWide = (automaticDiscounts || []).filter(
    (discount) => discount && discount.active !== false && discount.siteWide && Number(discount.percentage) > 0
  );
  const stackingPercent = siteWide
    .filter((discount) => discount.combinesWithCode)
    .reduce((sum, discount) => sum + Number(discount.percentage), 0);

  if (stackingPercent > 0) {
    const percentage = stackedCodePercentage(stackingPercent);
    const effectiveTotal = (toBasisPoints(percentage) + toBasisPoints(stackingPercent)) / 10000;
    return {
      percentage,
      shown: shownPercent(percentage),
      combinesWith: { ...NON_COMBINING },
      stackingPercent,
      effectiveTotal,
      mode: 'reduced-for-stack',
    };
  }

  return {
    percentage: MAX_TOTAL_DISCOUNT,
    shown: 30,
    combinesWith: { ...NON_COMBINING },
    stackingPercent: 0,
    effectiveTotal: MAX_TOTAL_DISCOUNT,
    mode: 'non-combining',
  };
}

export function buildBasicCodeDiscountInput({ code, title, percentage, startsAt, endsAt }) {
  if (!ENGLISH_CODE.test(String(code || ''))) {
    throw new Error('coupon code must be uppercase English ASCII');
  }
  const shown = Math.round(Number(percentage) * 100);
  if (!Number.isFinite(shown) || shown <= 0 || shown > 30) {
    throw new Error(`refusing coupon percentage ${percentage}: hard cap is 30%`);
  }
  return {
    title,
    code,
    startsAt: new Date(startsAt).toISOString(),
    endsAt: new Date(endsAt).toISOString(),
    context: { all: 'ALL' },
    customerGets: {
      value: { percentage: shown / 100 },
      items: { all: true },
    },
    usageLimit: 1,
    appliesOncePerCustomer: true,
    combinesWith: { ...NON_COMBINING },
  };
}

export function couponStillUsable(record, now, usageCount) {
  if (!record?.code) return false;
  const ends = new Date(record.ends_at || record.endsAt).getTime();
  const starts = new Date(record.starts_at || record.startsAt || record.created_at).getTime();
  const at = new Date(now).getTime();
  if (!Number.isFinite(ends) || !Number.isFinite(starts) || !(ends > at)) return false;
  if (at - starts > WEEK_MS) return false;
  const limit = Number(record.usage_limit || record.usageLimit || 1);
  if (usageCount != null && usageCount >= limit) return false;
  return true;
}

function readAlertAt(env) {
  const raw = env?.COUPON_CAMPAIGN_ALERT_AT;
  if (raw == null || String(raw).trim() === '') return 8;
  const alertAt = Number(String(raw).trim());
  if (!Number.isInteger(alertAt) || alertAt < 1) return 8;
  return alertAt;
}

/**
 * Unset or blank COUPON_CAMPAIGN_MAX_ISSUED means unlimited.
 * `max` is a soft reporting target. `hardStop` refuses new codes only when
 * COUPON_CAMPAIGN_HARD_STOP=true. `alertAt` defaults to 8.
 */
export function readCampaign(env = process.env) {
  const raw = env?.COUPON_CAMPAIGN_MAX_ISSUED;
  if (raw == null || String(raw).trim() === '') {
    return { max: null, id: null, alertAt: null, hardStop: false };
  }
  const max = Number(String(raw).trim());
  if (!Number.isInteger(max) || max < 0) {
    return { max: null, id: null, alertAt: null, hardStop: false };
  }
  const id = String(env.COUPON_CAMPAIGN_ID || 'default').trim() || 'default';
  const hardStop = String(env?.COUPON_CAMPAIGN_HARD_STOP || '').trim().toLowerCase() === 'true';
  return { max, id, alertAt: readAlertAt(env), hardStop };
}

/** One WhatsApp to Mor when the issued count hits the alert threshold. */
export function campaignAlertBody(issued, max) {
  return `שימו לב — הגענו כבר ל-${issued} מתוך ${max} קופונים בקמפיין הוואטסאפ! לא עוצר ב-${max} אוטומטית כדי לא לאבד לקוחות — רוצה להגדיל רשמית מעל ${max} או לעצור כשנגיע ל-${max}?`;
}

export function countLabel(issued, max) {
  if (max == null) return '';
  return `${issued}/${max}`;
}

export function managerNotice(body, label = '') {
  const count = label ? ` ${label}` : '';
  return `${MANAGER_PREFIX} ${body}${count}`;
}

export function formatExpiry(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jerusalem',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(date));
  const pick = (type) => parts.find((part) => part.type === type)?.value ?? '';
  const day = `${pick('day')}.${pick('month')}.${pick('year')}`;
  const time = `${pick('hour')}:${pick('minute')}`;
  return {
    date: day,
    time,
    customer: `${day} בשעה ${time}`,
    manager: `${day} ${time}`,
  };
}

export function customerKeys({ senderPhone, chatJid }) {
  return [...new Set([senderPhone, chatJid].filter(Boolean))];
}

function personLabel({ name, phone }) {
  const who = name || 'לקוח/ה';
  return phone ? `${who} (+${phone})` : who;
}

function customerHello(name) {
  return name ? `היי ${name},` : 'היי,';
}

/** Customer-facing copy. Throws if the forbidden word slipped in. */
export function customerText(lines) {
  const text = lines.filter(Boolean).join('\n');
  if (text.includes('בוט')) {
    throw new Error('refusing customer reply that contains בוט');
  }
  return text;
}

export function customerCouponReply({ name, code, shown, endsAt }) {
  const expiry = formatExpiry(endsAt);
  return customerText([
    customerHello(name),
    `שמחים שפנית אלינו. הקוד האישי שלך הוא ${code}.`,
    `הקוד נותן ${shown}% הנחה, תקף לשבוע, עד ${expiry.customer}, לשימוש אחד בלבד.`,
    `אפשר להזין אותו בקופה: ${STORE_URL}`,
    'צוות קלומית',
  ]);
}

export function customerRemindReply({ name, code, shown, endsAt }) {
  const expiry = formatExpiry(endsAt);
  return customerText([
    customerHello(name),
    `הקוד האישי שלך עדיין פעיל: ${code}.`,
    `הוא נותן ${shown}% הנחה, תקף לשבוע, עד ${expiry.customer}, לשימוש אחד בלבד.`,
    `אפשר להזין אותו בקופה: ${STORE_URL}`,
    'צוות קלומית',
  ]);
}

export function customerAskNameReply() {
  return customerText([
    'היי, בשמחה נכין לך קוד הנחה אישי.',
    'איך קוראים לך בשם הפרטי?',
    'צוות קלומית',
  ]);
}

export function customerSoldOutReply(name) {
  return customerText([
    `${customerHello(name)} הקודים האישיים למבצע הזה כבר נתפסו.`,
    'נשמח לעזור לך למצוא תיק בכל זאת.',
    'צוות קלומית',
  ]);
}

export function customerCapReply(name) {
  return customerText([
    `${customerHello(name)} כרגע יש באתר הנחה שממצה את תקרת ההנחה, ולכן אין קוד נוסף שאפשר להוסיף מעליה.`,
    'צוות קלומית',
  ]);
}

export function customerFollowUpReply(name) {
  return customerText([
    `${customerHello(name)} קיבלנו את הבקשה להנחה ונחזור אליך מכאן בהקדם.`,
    'צוות קלומית',
  ]);
}

function weekWindow(messageAt) {
  const startsAt = new Date(messageAt);
  if (Number.isNaN(startsAt.getTime())) {
    const now = new Date();
    return { startsAt: now, endsAt: new Date(now.getTime() + WEEK_MS) };
  }
  return { startsAt, endsAt: new Date(startsAt.getTime() + WEEK_MS) };
}

async function latestRow(store, keys) {
  let best = null;
  for (const key of keys) {
    const row = await store.findLatest(key);
    if (!row) continue;
    const at = new Date(row.created_at || 0).getTime();
    const bestAt = best ? new Date(best.created_at || 0).getTime() : -1;
    if (at >= bestAt) best = row;
  }
  return best;
}

async function findActiveCoupon(store, keys, now, shopify) {
  let best = null;
  for (const key of keys) {
    const row = await store.findLatestIssued(key);
    if (!couponStillUsable(row, now)) continue;
    const at = new Date(row.created_at || 0).getTime();
    const bestAt = best ? new Date(best.created_at || 0).getTime() : -1;
    if (at >= bestAt) best = row;
  }
  if (!best || !shopify?.findCode) return best;
  try {
    const remote = await shopify.findCode(best.code);
    if (!remote) return best;
    if (remote.status && remote.status !== 'ACTIVE') return null;
    if (remote.usageCount != null && remote.usageCount >= 1) return null;
  } catch {
    // Local row is enough when Shopify cannot be read.
  }
  return best;
}

async function campaignLabel(store, campaign, issuedSoFar) {
  if (campaign.max == null) return '';
  const issued = issuedSoFar == null ? await store.countIssued(campaign.id) : issuedSoFar;
  return countLabel(issued, campaign.max);
}

async function allocateCode({ desired, customerKey, plan, startsAt, endsAt, store, shopify }) {
  let code = desired;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const input = buildBasicCodeDiscountInput({
      code,
      title: `קלומית וואטסאפ · ${plan.shown}%`,
      percentage: plan.percentage,
      startsAt,
      endsAt,
    });
    const created = await shopify.createCode(input);
    if (created?.ok) {
      return {
        code,
        id: created.id || null,
        reused: false,
        startsAt,
        endsAt,
        percentage: plan.percentage,
        shown: plan.shown,
        input,
      };
    }
    if (!created?.collision) {
      throw new Error(created?.message || 'shopify_discount_failed');
    }
    const holder = await store.findByCode(code);
    let remote = null;
    try {
      remote = await shopify.findCode(code);
    } catch {
      remote = null;
    }
    const sameCustomer = holder?.customer_key === customerKey;
    const remoteUsable =
      remote &&
      couponStillUsable(
        { code, starts_at: remote.startsAt, ends_at: remote.endsAt, usageLimit: remote.usageLimit },
        Date.now(),
        remote.usageCount
      );
    if (sameCustomer && (remoteUsable || !remote)) {
      return {
        code,
        id: remote?.id || holder.shopify_discount_id || null,
        reused: true,
        startsAt: remote?.startsAt || holder.starts_at,
        endsAt: remote?.endsAt || holder.ends_at,
        percentage: Number(holder.percentage),
        shown: shownPercent(holder.percentage),
        input,
      };
    }
    code = `${desired}-${attempt + 1}`;
  }
  throw new Error('coupon_code_collision');
}

/**
 * Handle one inbound customer text. Returns `{ action }` and does nothing
 * unless the customer asked for a discount or is answering a name question.
 */
export async function handlePersonalCouponMessage({
  chatJid,
  senderPhone = null,
  senderName = null,
  text,
  messageAt = new Date(),
  env = process.env,
  store,
  shopify,
  sendToCustomer,
  notifyManager,
}) {
  const keys = customerKeys({ senderPhone, chatJid });
  const primaryKey = senderPhone || chatJid;
  if (!primaryKey || !store) return { action: 'ignore' };

  const now = new Date(messageAt);
  const intent = isDiscountRequest(text);
  const pending = await latestRow(store, keys);
  const pendingFresh =
    pending?.decision === 'asked_name' &&
    now.getTime() - new Date(pending.created_at || 0).getTime() <= NAME_WAIT_MS;

  let displayName = extractCouponName(senderName);
  let answeringName = false;
  if (pendingFresh && !intent && messageLooksLikeName(text)) {
    displayName = extractCouponName(text);
    answeringName = Boolean(displayName);
  }
  if (!intent && !answeringName) return { action: 'ignore' };

  const campaign = readCampaign(env);
  const codeName = displayName ? englishCouponToken(displayName) : null;
  const person = () => personLabel({ name: displayName, phone: senderPhone });

  const notify = async (body, label) => {
    if (!notifyManager) return;
    await notifyManager(managerNotice(body, label));
  };
  const reply = async (body) => {
    if (sendToCustomer) await sendToCustomer(customerText([body]));
  };

  if (!displayName || !codeName) {
    await store.insert({
      customer_key: primaryKey,
      customer_phone: senderPhone,
      chat_jid: chatJid,
      customer_name: null,
      decision: 'asked_name',
      campaign_id: campaign.id,
      created_at: now.toISOString(),
    });
    const label = await campaignLabel(store, campaign);
    await reply(customerAskNameReply());
    await notify(`בקשת קופון בלי שם עבור ${person()} — ביקשנו שם פרטי`, label);
    return { action: 'asked_name' };
  }

  const active = await findActiveCoupon(store, keys, now, shopify);
  if (active) {
    const shown = shownPercent(active.percentage);
    const label = await campaignLabel(store, campaign);
    await reply(
      customerRemindReply({ name: displayName, code: active.code, shown, endsAt: active.ends_at })
    );
    const expiry = formatExpiry(active.ends_at);
    await notify(
      `תזכורת: קופון אישי פעיל ${active.code} (${shown}%, תקף ל-7 ימים עד ${expiry.manager}, שימוש אחד) עבור הלקוח/ה ${person()} — לא הונפק קוד חדש`,
      label
    );
    return { action: 'reminded', code: active.code };
  }

  if (!shopify?.isConfigured) {
    const label = await campaignLabel(store, campaign);
    await reply(customerFollowUpReply(displayName));
    await notify(
      `בקשת קופון לא הונפקה עבור הלקוח/ה ${person()} — חסר SHOPIFY_ADMIN_API_TOKEN על שרת הוואטסאפ (אותו טוקן של האתר, עם read_discounts ו-write_discounts)`,
      label
    );
    return { action: 'not_configured' };
  }

  if (campaign.max != null && campaign.hardStop) {
    const issued = await store.countIssued(campaign.id);
    if (issued >= campaign.max) {
      const label = countLabel(issued, campaign.max);
      await store.insert({
        customer_key: primaryKey,
        customer_phone: senderPhone,
        chat_jid: chatJid,
        customer_name: displayName,
        decision: 'sold_out',
        campaign_id: campaign.id,
        created_at: now.toISOString(),
      });
      await reply(customerSoldOutReply(displayName));
      await notify(`לא הונפק קופון — המכסה מלאה עבור הלקוח/ה ${person()}`, label);
      return { action: 'sold_out' };
    }
  }

  let automatic = [];
  let automaticRead = true;
  try {
    automatic = (await shopify.listAutomatic()) || [];
  } catch {
    automaticRead = false;
    automatic = [];
  }
  const plan = resolveCouponPercentage(automatic);
  if (plan.percentage > MAX_TOTAL_DISCOUNT + 1e-9) {
    throw new Error('coupon plan exceeded the 30% cap');
  }
  // A stacking automatic discount that is already at 30% leaves percentage 0.
  // That existing discount can sit above the cap by itself; we add nothing.
  if (
    plan.percentage > 0 &&
    plan.mode === 'reduced-for-stack' &&
    plan.effectiveTotal > MAX_TOTAL_DISCOUNT + 1e-6
  ) {
    throw new Error('stacked coupon would exceed the 30% cap');
  }
  if (plan.percentage <= 0) {
    const label = await campaignLabel(store, campaign);
    await reply(customerCapReply(displayName));
    await notify(
      `לא הונפק קופון עבור הלקוח/ה ${person()} — הנחה אוטומטית פעילה כבר ממצה את תקרת ה-30%`,
      label
    );
    return { action: 'cap_blocked' };
  }

  const { startsAt, endsAt } = weekWindow(now);
  const desired = buildCouponCode(displayName, plan.percentage);
  if (!desired) {
    await store.insert({
      customer_key: primaryKey,
      customer_phone: senderPhone,
      chat_jid: chatJid,
      customer_name: displayName,
      decision: 'asked_name',
      campaign_id: campaign.id,
      created_at: now.toISOString(),
    });
    const label = await campaignLabel(store, campaign);
    await reply(customerAskNameReply());
    await notify(`בקשת קופון בלי שם אנגלי עבור ${person()} — ביקשנו שם פרטי`, label);
    return { action: 'asked_name' };
  }
  let allocated;
  try {
    allocated = await allocateCode({
      desired,
      customerKey: primaryKey,
      plan,
      startsAt,
      endsAt,
      store,
      shopify,
    });
  } catch (error) {
    const label = await campaignLabel(store, campaign);
    await reply(customerFollowUpReply(displayName));
    await notify(`בקשת קופון נכשלה עבור הלקוח/ה ${person()} — ${error?.message || error}`, label);
    return { action: 'failed' };
  }

  if (allocated.reused) {
    const label = await campaignLabel(store, campaign);
    await reply(
      customerRemindReply({
        name: displayName,
        code: allocated.code,
        shown: allocated.shown,
        endsAt: allocated.endsAt,
      })
    );
    const expiry = formatExpiry(allocated.endsAt);
    await notify(
      `תזכורת: קופון אישי פעיל ${allocated.code} (${allocated.shown}%, תקף ל-7 ימים עד ${expiry.manager}, שימוש אחד) עבור הלקוח/ה ${person()} — לא הונפק קוד חדש`,
      label
    );
    return { action: 'reminded', code: allocated.code };
  }

  await store.insert({
    customer_key: primaryKey,
    customer_phone: senderPhone,
    chat_jid: chatJid,
    customer_name: displayName,
    code: allocated.code,
    percentage: allocated.percentage,
    starts_at: new Date(allocated.startsAt).toISOString(),
    ends_at: new Date(allocated.endsAt).toISOString(),
    shopify_discount_id: allocated.id,
    decision: 'issued',
    campaign_id: campaign.id,
    created_at: now.toISOString(),
  });

  const issuedCount = campaign.max == null ? null : await store.countIssued(campaign.id);
  const label = countLabel(issuedCount, campaign.max);
  const unread = automaticRead ? '' : ' הנחות אוטומטיות לא נקראו, הקוד לא משולב עם מבצעים.';
  await reply(
    customerCouponReply({
      name: displayName,
      code: allocated.code,
      shown: allocated.shown,
      endsAt: allocated.endsAt,
    })
  );
  const expiry = formatExpiry(allocated.endsAt);
  await notify(
    `הונפק קופון אישי ${allocated.code} (${allocated.shown}%, תקף ל-7 ימים עד ${expiry.manager}, שימוש אחד) עבור הלקוח/ה ${person()}.${unread}`,
    label
  );
  if (campaign.max != null && campaign.alertAt != null && Number(issuedCount) === campaign.alertAt) {
    await notify(campaignAlertBody(Number(issuedCount), campaign.max));
  }
  return {
    action: 'issued',
    code: allocated.code,
    percentage: allocated.percentage,
    startsAt: new Date(allocated.startsAt).toISOString(),
    endsAt: new Date(allocated.endsAt).toISOString(),
    combinesWith: allocated.input.combinesWith,
    countLabel: label,
  };
}
