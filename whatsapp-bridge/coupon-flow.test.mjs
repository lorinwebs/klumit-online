import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_TOTAL_DISCOUNT,
  NON_COMBINING,
  STORE_URL,
  WEEK_MS,
  buildBasicCodeDiscountInput,
  buildCouponCode,
  campaignAlertBody,
  countLabel,
  customerCouponReply,
  extractCouponName,
  formatExpiry,
  handlePersonalCouponMessage,
  isDiscountRequest,
  managerNotice,
  readCampaign,
  resolveCouponPercentage,
  sanitizeCouponName,
  englishCouponToken,
  stackedCodePercentage,
} from './coupon-flow.mjs';
import { createMemoryCouponStore } from './coupon-store.mjs';
import { isCodeCollision, parseAutomaticDiscounts, parseCodeNode } from './shopify-discount.mjs';

const MESSAGE_AT = new Date('2026-12-12T07:33:00.000Z');
const ENDS_AT = new Date(MESSAGE_AT.getTime() + WEEK_MS);

function fakeShopify(overrides = {}) {
  const created = [];
  return {
    isConfigured: overrides.isConfigured !== false,
    created,
    async listAutomatic() {
      if (overrides.listError) throw new Error('automatic discounts unavailable');
      return overrides.automatic || [];
    },
    async findCode(code) {
      return overrides.findCode ? overrides.findCode(code) : null;
    },
    async createCode(input) {
      created.push(input);
      if (overrides.createCode) return overrides.createCode(input, created);
      return { ok: true, id: 'gid://shopify/DiscountCodeNode/1' };
    },
  };
}

async function runCoupon(overrides = {}) {
  const customer = [];
  const manager = [];
  const store = overrides.store || createMemoryCouponStore();
  const shopify = overrides.shopify || fakeShopify(overrides);
  const result = await handlePersonalCouponMessage({
    chatJid: '972501111111@s.whatsapp.net',
    senderPhone: '972501111111',
    senderName: 'לורין',
    text: 'אפשר קופון?',
    messageAt: MESSAGE_AT,
    env: overrides.env || {},
    store,
    shopify,
    sendToCustomer: async (text) => {
      customer.push(text);
    },
    notifyManager: async (text) => {
      manager.push(text);
    },
    ...overrides.message,
  });
  return { result, customer, manager, store, shopify };
}

function assertCustomerVoice(text) {
  assert.equal(text.includes('בוט'), false);
  assert.match(text, /צוות קלומית/);
}

function assertEnglishCode(code) {
  assert.equal(typeof code, 'string');
  assert.match(code, /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/);
  assert.equal(/[\u0590-\u05FF]/.test(code), false);
}

async function seedIssued(store, count, campaignId = 'default') {
  for (let i = 0; i < count; i += 1) {
    await store.insert({
      customer_key: `seed-${campaignId}-${i}`,
      decision: 'issued',
      campaign_id: campaignId,
      code: `SEED${i}-KLUMIT-30`,
      percentage: 0.3,
      starts_at: MESSAGE_AT.toISOString(),
      ends_at: ENDS_AT.toISOString(),
      created_at: MESSAGE_AT.toISOString(),
    });
  }
}

describe('discount intent', () => {
  it('triggers on Hebrew and English discount requests', () => {
    for (const text of [
      'אפשר הנחה?',
      'יש קופון?',
      'קוד הנחה בבקשה',
      'יש מבצע על התיקים?',
      'אפשר להוריד במחיר',
      'any discount?',
      'coupon please',
      'do you have a promo code',
      'looking for a better price',
    ]) {
      assert.equal(isDiscountRequest(text), true, text);
    }
  });

  it('does not trigger on general product questions', () => {
    for (const text of [
      'מה המידות של התיק?',
      'יש לכם את התיק בצבע שחור?',
      'מתי מגיע המשלוח?',
      'כמה עולה התיק?',
      'what colors do you have?',
      'is this bag in stock?',
    ]) {
      assert.equal(isDiscountRequest(text), false, text);
    }
  });

  it('does not issue a coupon for a product question', async () => {
    const shopify = fakeShopify();
    const { result, customer, manager } = await runCoupon({
      shopify,
      message: { text: 'מה המידות של התיק?', senderName: 'לורין' },
    });
    assert.equal(result.action, 'ignore');
    assert.equal(shopify.created.length, 0);
    assert.deepEqual(customer, []);
    assert.deepEqual(manager, []);
  });
});

describe('personal coupon for לורין', () => {
  it('creates LORIN-KLUMIT-30 for 7 days at 30% and tells Mor', async () => {
    const shopify = fakeShopify();
    const store = createMemoryCouponStore();
    for (const key of ['972501000001', '972501000002']) {
      await store.insert({
        customer_key: key,
        decision: 'issued',
        campaign_id: 'default',
        code: `${key}-KLUMIT-30`,
        percentage: 0.3,
        starts_at: MESSAGE_AT.toISOString(),
        ends_at: ENDS_AT.toISOString(),
        created_at: MESSAGE_AT.toISOString(),
      });
    }

    const { result, customer, manager } = await runCoupon({
      store,
      shopify,
      env: { COUPON_CAMPAIGN_MAX_ISSUED: '10' },
      message: { senderName: 'לורין חייט', text: 'אפשר קופון?' },
    });

    assert.equal(result.action, 'issued');
    assert.equal(result.code, 'LORIN-KLUMIT-30');
    assertEnglishCode(result.code);
    assert.equal(result.percentage, 0.3);
    assert.equal(result.startsAt, MESSAGE_AT.toISOString());
    assert.equal(result.endsAt, ENDS_AT.toISOString());
    assert.equal(new Date(result.endsAt).getTime() - new Date(result.startsAt).getTime(), WEEK_MS);
    assert.deepEqual(result.combinesWith, NON_COMBINING);
    assert.equal(result.countLabel, '3/10');

    const input = shopify.created[0];
    assert.equal(input.code, 'LORIN-KLUMIT-30');
    assertEnglishCode(input.code);
    assert.equal(input.customerGets.value.percentage, 0.3);
    assert.equal(input.customerGets.value.percentage <= MAX_TOTAL_DISCOUNT, true);
    assert.deepEqual(input.combinesWith, NON_COMBINING);
    assert.equal(input.usageLimit, 1);
    assert.equal(input.appliesOncePerCustomer, true);
    assert.equal(input.startsAt, MESSAGE_AT.toISOString());
    assert.equal(input.endsAt, ENDS_AT.toISOString());
    assert.equal(input.context.all, 'ALL');
    assert.equal(input.customerGets.items.all, true);

    const expiry = formatExpiry(ENDS_AT);
    assert.equal(customer.length, 1);
    assertCustomerVoice(customer[0]);
    assert.match(customer[0], /היי לורין,/);
    assert.match(customer[0], /LORIN-KLUMIT-30/);
    assert.equal(customer[0].includes('קלומית-30'), false);
    assert.match(customer[0], /30%/);
    assert.match(customer[0], /תקף לשבוע/);
    assert.match(customer[0], new RegExp(expiry.customer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(customer[0], new RegExp(expiry.date.replace(/\./g, '\\.')));
    assert.match(customer[0], new RegExp(STORE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

    assert.equal(manager.length, 1);
    assert.match(manager[0], /^גרוק בוט:/);
    assert.match(manager[0], /הונפק קופון אישי LORIN-KLUMIT-30/);
    assert.match(manager[0], /30%/);
    assert.match(manager[0], /שימוש אחד/);
    assert.match(manager[0], /3\/10/);
    assert.match(manager[0], /לורין/);
  });

  it('asks for a first name when the contact has none, then issues the code', async () => {
    const shopify = fakeShopify();
    const store = createMemoryCouponStore();
    const first = await runCoupon({
      store,
      shopify,
      message: { senderName: '😀', text: 'יש הנחה?' },
    });
    assert.equal(first.result.action, 'asked_name');
    assert.equal(shopify.created.length, 0);
    assertCustomerVoice(first.customer[0]);
    assert.match(first.customer[0], /שם הפרטי/);
    assert.match(first.manager[0], /^גרוק בוט:/);

    const second = await runCoupon({
      store,
      shopify,
      message: {
        senderName: '😀',
        text: 'לורין',
        messageAt: new Date(MESSAGE_AT.getTime() + 60_000),
      },
    });
    assert.equal(second.result.action, 'issued');
    assert.equal(second.result.code, 'LORIN-KLUMIT-30');
    assertEnglishCode(second.result.code);
    assert.match(second.customer[0], /היי לורין,/);
    assert.match(second.customer[0], /תקף לשבוע/);
    assert.equal(second.customer[0].includes('בוט'), false);
    assert.match(second.manager[0], /^גרוק בוט:/);
  });
});

describe('30% cap and non-combining', () => {
  it('never returns a percentage above 30 and keeps combinesWith off', () => {
    assert.equal(stackedCodePercentage(0), 0.3);
    assert.equal(stackedCodePercentage(0.2), 0.1);
    assert.equal(Math.round((stackedCodePercentage(0.2) + 0.2) * 10000) / 10000 <= 0.3, true);
    assert.equal(stackedCodePercentage(0.5), 0);
    assert.equal(stackedCodePercentage(-1), 0.3);
    assert.throws(() => buildBasicCodeDiscountInput({
      code: 'LORIN-KLUMIT-40',
      title: 'too high',
      percentage: 0.4,
      startsAt: MESSAGE_AT,
      endsAt: ENDS_AT,
    }), /hard cap is 30%/);
    assert.throws(() => buildBasicCodeDiscountInput({
      code: 'לורין-קלומית-30',
      title: 'hebrew',
      percentage: 0.3,
      startsAt: MESSAGE_AT,
      endsAt: ENDS_AT,
    }), /uppercase English ASCII/);
    assert.throws(() => buildBasicCodeDiscountInput({
      code: 'LORIN-קלומית-30',
      title: 'mixed',
      percentage: 0.3,
      startsAt: MESSAGE_AT,
      endsAt: ENDS_AT,
    }), /uppercase English ASCII/);

    const open = resolveCouponPercentage([
      { active: true, siteWide: true, percentage: 0.2, combinesWithCode: false },
    ]);
    assert.equal(open.mode, 'non-combining');
    assert.equal(open.percentage, 0.3);
    assert.equal(open.effectiveTotal, 0.3);
    assert.notEqual(open.effectiveTotal, 0.5);
    assert.deepEqual(open.combinesWith, NON_COMBINING);

    const stacking = resolveCouponPercentage([
      { active: true, siteWide: true, percentage: 0.2, combinesWithCode: true },
    ]);
    assert.equal(stacking.mode, 'reduced-for-stack');
    assert.equal(stacking.percentage, 0.1);
    assert.equal(stacking.effectiveTotal <= 0.3, true);
    assert.deepEqual(stacking.combinesWith, NON_COMBINING);

    const collectionOnly = resolveCouponPercentage([
      { active: true, siteWide: false, percentage: 0.2, combinesWithCode: true },
    ]);
    assert.equal(collectionOnly.percentage, 0.3);

    const exhausted = resolveCouponPercentage([
      { active: true, siteWide: true, percentage: 0.4, combinesWithCode: true },
    ]);
    assert.equal(exhausted.percentage, 0);
    assert.equal(exhausted.effectiveTotal <= 0.3 || exhausted.percentage === 0, true);
  });

  it('reads a 20% site-wide automatic discount and still caps the code', () => {
    const quiet = parseAutomaticDiscounts({
      discountNodes: {
        nodes: [
          {
            discount: {
              __typename: 'DiscountAutomaticBasic',
              title: 'מבצע חנוכה – 20% על כל האתר',
              status: 'ACTIVE',
              combinesWith: {
                orderDiscounts: false,
                productDiscounts: false,
                shippingDiscounts: false,
              },
              customerGets: {
                value: { percentage: 0.2 },
                items: { allItems: true },
              },
            },
          },
        ],
      },
    });
    const quietPlan = resolveCouponPercentage(quiet);
    assert.equal(quiet[0].siteWide, true);
    assert.equal(quiet[0].combinesWithCode, false);
    assert.equal(quietPlan.percentage, 0.3);
    assert.deepEqual(quietPlan.combinesWith, NON_COMBINING);

    const combining = parseAutomaticDiscounts({
      discountNodes: {
        nodes: [
          {
            discount: {
              __typename: 'DiscountAutomaticBasic',
              title: '20% stackable',
              status: 'ACTIVE',
              combinesWith: {
                orderDiscounts: true,
                productDiscounts: true,
                shippingDiscounts: false,
              },
              customerGets: {
                value: { percentage: 0.2 },
                items: { allItems: true },
              },
            },
          },
        ],
      },
    });
    const combiningPlan = resolveCouponPercentage(combining);
    assert.equal(combiningPlan.percentage, 0.1);
    assert.equal(combiningPlan.effectiveTotal <= 0.3, true);
    assert.deepEqual(combiningPlan.combinesWith, NON_COMBINING);
  });

  it('issues 30% when the 20% sale does not combine, and 10% when it does', async () => {
    const separate = fakeShopify({
      automatic: [{ active: true, siteWide: true, percentage: 0.2, combinesWithCode: false }],
    });
    const separateRun = await runCoupon({ shopify: separate });
    assert.equal(separateRun.result.code, 'LORIN-KLUMIT-30');
    assert.equal(separate.created[0].customerGets.value.percentage, 0.3);
    assert.deepEqual(separate.created[0].combinesWith, NON_COMBINING);

    const stacked = fakeShopify({
      automatic: [{ active: true, siteWide: true, percentage: 0.2, combinesWithCode: true }],
    });
    const stackedRun = await runCoupon({ shopify: stacked });
    assert.equal(stackedRun.result.code, 'LORIN-KLUMIT-10');
    assert.equal(stacked.created[0].customerGets.value.percentage, 0.1);
    assert.deepEqual(stacked.created[0].combinesWith, NON_COMBINING);
    assert.match(stackedRun.customer[0], /תקף לשבוע/);
    assert.equal(stackedRun.customer[0].includes('בוט'), false);
    assert.match(stackedRun.manager[0], /^גרוק בוט:/);

    const blocked = fakeShopify({
      automatic: [{ active: true, siteWide: true, percentage: 0.4, combinesWithCode: true }],
    });
    const blockedRun = await runCoupon({ shopify: blocked });
    assert.equal(blockedRun.result.action, 'cap_blocked');
    assert.equal(blocked.created.length, 0);
    assertCustomerVoice(blockedRun.customer[0]);
    assert.match(blockedRun.manager[0], /^גרוק בוט:/);
  });
});

describe('repeat requests and the campaign cap', () => {
  it('reminds the same customer instead of creating a second code within 7 days', async () => {
    const shopify = fakeShopify();
    const store = createMemoryCouponStore();
    const env = { COUPON_CAMPAIGN_MAX_ISSUED: '10' };
    const first = await runCoupon({ store, shopify, env });
    assert.equal(first.result.code, 'LORIN-KLUMIT-30');

    const second = await runCoupon({
      store,
      shopify,
      env,
      message: { text: 'אפשר שוב קופון?', messageAt: new Date(MESSAGE_AT.getTime() + 24 * 60 * 60 * 1000) },
    });
    assert.equal(second.result.action, 'reminded');
    assert.equal(second.result.code, 'LORIN-KLUMIT-30');
    assert.equal(shopify.created.length, 1);
    assert.match(second.customer[0], /תקף לשבוע/);
    assert.match(second.customer[0], /LORIN-KLUMIT-30/);
    assert.equal(second.customer[0].includes('בוט'), false);
    assert.match(second.manager[0], /^גרוק בוט:/);
    assert.match(second.manager[0], /לא הונפק קוד חדש/);
    assert.match(second.manager[0], /1\/10/);
    assert.equal(await store.countIssued('default'), 1);
  });

  it('appends a short suffix when Shopify already has that code', async () => {
    const shopify = fakeShopify({
      createCode(input) {
        if (input.code === 'LORIN-KLUMIT-30') {
          return { ok: false, collision: true, message: 'Code must be unique' };
        }
        return { ok: true, id: 'gid://shopify/DiscountCodeNode/2' };
      },
    });
    const store = createMemoryCouponStore();
    await store.insert({
      customer_key: '972509999999',
      decision: 'issued',
      code: 'LORIN-KLUMIT-30',
      percentage: 0.3,
      starts_at: MESSAGE_AT.toISOString(),
      ends_at: ENDS_AT.toISOString(),
      created_at: MESSAGE_AT.toISOString(),
    });
    const { result, customer, manager } = await runCoupon({ store, shopify });
    assert.equal(result.action, 'issued');
    assert.equal(result.code, 'LORIN-KLUMIT-30-2');
    assert.match(customer[0], /LORIN-KLUMIT-30-2/);
    assert.match(customer[0], /תקף לשבוע/);
    assert.equal(customer[0].includes('בוט'), false);
    assert.match(manager[0], /^גרוק בוט:/);
    assert.deepEqual(shopify.created[1].combinesWith, NON_COMBINING);
  });

  it('stops at the campaign cap only when COUPON_CAMPAIGN_HARD_STOP is true', async () => {
    const shopify = fakeShopify();
    const store = createMemoryCouponStore();
    for (let i = 0; i < 10; i += 1) {
      await store.insert({
        customer_key: `9725000000${i}`,
        decision: 'issued',
        campaign_id: 'first-10',
        code: `NAME${i}-KLUMIT-30`,
        percentage: 0.3,
        starts_at: MESSAGE_AT.toISOString(),
        ends_at: ENDS_AT.toISOString(),
        created_at: MESSAGE_AT.toISOString(),
      });
    }
    const { result, customer, manager } = await runCoupon({
      store,
      shopify,
      env: {
        COUPON_CAMPAIGN_MAX_ISSUED: '10',
        COUPON_CAMPAIGN_ID: 'first-10',
        COUPON_CAMPAIGN_HARD_STOP: 'true',
      },
    });
    assert.equal(result.action, 'sold_out');
    assert.equal(shopify.created.length, 0);
    assertCustomerVoice(customer[0]);
    assert.match(customer[0], /נתפסו/);
    assert.match(manager[0], /^גרוק בוט:/);
    assert.match(manager[0], /10\/10/);
    assert.equal(await store.countIssued('first-10'), 10);
  });

  it('leaves the cap unlimited when the env var is unset', async () => {
    assert.deepEqual(readCampaign({}), { max: null, id: null, alertAt: null, hardStop: false });
    assert.deepEqual(readCampaign({ COUPON_CAMPAIGN_MAX_ISSUED: '10' }), {
      max: 10,
      id: 'default',
      alertAt: 8,
      hardStop: false,
    });
    assert.equal(
      readCampaign({ COUPON_CAMPAIGN_MAX_ISSUED: '10', COUPON_CAMPAIGN_HARD_STOP: 'false' }).hardStop,
      false
    );
    assert.equal(
      readCampaign({ COUPON_CAMPAIGN_MAX_ISSUED: '10', COUPON_CAMPAIGN_HARD_STOP: 'true' }).hardStop,
      true
    );
    assert.equal(
      readCampaign({ COUPON_CAMPAIGN_MAX_ISSUED: '10', COUPON_CAMPAIGN_ALERT_AT: '6' }).alertAt,
      6
    );
    assert.equal(countLabel(3, null), '');
    assert.equal(managerNotice('הונפק קופון אישי LORIN-KLUMIT-30', '').startsWith('גרוק בוט:'), true);

    const shopify = fakeShopify();
    const store = createMemoryCouponStore();
    for (let i = 0; i < 10; i += 1) {
      await store.insert({
        customer_key: `other-${i}`,
        decision: 'issued',
        campaign_id: 'default',
        code: `OTHER${i}-KLUMIT-30`,
        percentage: 0.3,
        starts_at: MESSAGE_AT.toISOString(),
        ends_at: ENDS_AT.toISOString(),
        created_at: MESSAGE_AT.toISOString(),
      });
    }
    const { result, manager } = await runCoupon({ store, shopify, env: {} });
    assert.equal(result.action, 'issued');
    assert.equal(result.code, 'LORIN-KLUMIT-30');
    assert.equal(/\d+\/\d+/.test(manager[0]), false);
    assert.match(manager[0], /^גרוק בוט:/);
  });
});

describe('name cleanup and shopify error codes', () => {
  it('keeps the display name and builds an uppercase English code', () => {
    assert.equal(sanitizeCouponName('  לורין  '), 'לורין');
    assert.equal(extractCouponName('לורין חייט'), 'לורין');
    assert.equal(extractCouponName('לוֹרִין חייט'), 'לורין');
    assert.equal(extractCouponName('  Mary Ann '), 'Mary');
    assert.equal(extractCouponName('Lorin Hayat'), 'Lorin');
    assert.equal(extractCouponName('קוראים לי לורין'), 'לורין');
    assert.equal(extractCouponName('😀'), null);
    assert.equal(extractCouponName('בוט'), null);
    assert.equal(extractCouponName('Мор'), null);
    assert.equal(buildCouponCode('לורין', 0.3), 'LORIN-KLUMIT-30');
    assert.equal(buildCouponCode('Lorin Hayat', 0.3), 'LORIN-KLUMIT-30');
    assert.equal(buildCouponCode('😀', 0.3), null);
    assert.equal(buildCouponCode('123', 0.3), null);
    assert.equal(englishCouponToken('Anna'), 'ANNA');
    assert.equal(englishCouponToken('José'), 'JOSE');
  });

  it('maps Hebrew first names to uppercase ASCII and transliterates unknown ones', () => {
    const known = {
      לורין: 'LORIN',
      מור: 'MOR',
      מיכל: 'MICHAL',
      נועה: 'NOA',
      מאיה: 'MAYA',
      שירה: 'SHIRA',
      תמר: 'TAMAR',
      יעל: 'YAEL',
      דנה: 'DANA',
      רוני: 'RONI',
      עומר: 'OMER',
      דניאל: 'DANIEL',
      איתי: 'ITAI',
      אורי: 'ORI',
      אבי: 'AVI',
      יוסי: 'YOSSI',
      לירון: 'LIRON',
      שני: 'SHANI',
      עדי: 'ADI',
      גל: 'GAL',
      הילה: 'HILA',
      לינוי: 'LINOY',
      קורל: 'CORAL',
      אגם: 'AGAM',
      אביגיל: 'AVIGAIL',
      אסתר: 'ESTHER',
      שרה: 'SARAH',
      רבקה: 'RIVKA',
      רחל: 'RACHEL',
      נועם: 'NOAM',
    };
    for (const [hebrew, english] of Object.entries(known)) {
      const code = buildCouponCode(hebrew, 0.3);
      assert.equal(code, `${english}-KLUMIT-30`, hebrew);
      assertEnglishCode(code);
    }
    assert.equal(englishCouponToken('Lorin'), 'LORIN');
    assert.equal(buildCouponCode('לוֹרִין', 0.3), 'LORIN-KLUMIT-30');
    // Absent from the dictionary, so the phonetic fallback runs.
    assert.equal(buildCouponCode('מורין', 0.3), 'MORIN-KLUMIT-30');
    assert.equal(buildCouponCode('מוֹרִין', 0.3), 'MORIN-KLUMIT-30');
    assert.equal(buildCouponCode('ברקן', 0.3), 'BARAKAN-KLUMIT-30');
    assertEnglishCode(buildCouponCode('מורין', 0.3));
    assert.equal(/([A-Z])\1/.test(englishCouponToken('מורין')), false);
    assert.equal(/([A-Z])\1/.test(englishCouponToken('ברקן')), false);
  });

  it('issues ASCII codes and keeps the original name in the greeting', async () => {
    const cases = [
      ['לורין', 'LORIN-KLUMIT-30', 'היי לורין,'],
      ['מור', 'MOR-KLUMIT-30', 'היי מור,'],
      ['מורין', 'MORIN-KLUMIT-30', 'היי מורין,'],
      ['Lorin Hayat', 'LORIN-KLUMIT-30', 'היי Lorin,'],
    ];
    for (let i = 0; i < cases.length; i += 1) {
      const [senderName, code, greeting] = cases[i];
      const shopify = fakeShopify();
      const phone = `97252000000${i}`;
      const { result, customer } = await runCoupon({
        shopify,
        message: {
          senderName,
          senderPhone: phone,
          chatJid: `${phone}@s.whatsapp.net`,
          text: 'אפשר קופון?',
        },
      });
      assert.equal(result.action, 'issued', senderName);
      assert.equal(result.code, code, senderName);
      assertEnglishCode(result.code);
      assert.equal(shopify.created[0].code, code);
      assert.match(customer[0], new RegExp(greeting.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      assert.equal(customer[0].includes('קלומית-30'), false);
      assert.match(customer[0], /תקף לשבוע/);
    }
  });

  it('treats a duplicate Shopify code error as a collision', () => {
    assert.equal(isCodeCollision([{ code: 'DUPLICATE', message: 'Code must be unique' }]), true);
    assert.equal(isCodeCollision([{ code: 'INVALID', message: 'Title is blank' }]), false);
    assert.equal(
      parseCodeNode({
        codeDiscountNodeByCode: {
          id: 'gid://shopify/DiscountCodeNode/9',
          codeDiscount: { status: 'ACTIVE', endsAt: ENDS_AT.toISOString(), asyncUsageCount: 0, usageLimit: 1 },
        },
      }).status,
      'ACTIVE'
    );
  });

  it('does not invent a code when Shopify is not configured', async () => {
    const { result, customer, manager, shopify } = await runCoupon({
      shopify: fakeShopify({ isConfigured: false }),
    });
    assert.equal(result.action, 'not_configured');
    assert.equal(shopify.created.length, 0);
    assertCustomerVoice(customer[0]);
    assert.match(manager[0], /^גרוק בוט:/);
    assert.match(manager[0], /SHOPIFY_ADMIN_API_TOKEN/);
  });
});

describe('customer coupon copy', () => {
  it('states the week and the exact expiry without saying בוט', () => {
    const text = customerCouponReply({
      name: 'לורין',
      code: 'LORIN-KLUMIT-30',
      shown: 30,
      endsAt: ENDS_AT,
    });
    const expiry = formatExpiry(ENDS_AT);
    assert.match(text, /היי לורין,/);
    assert.match(text, /LORIN-KLUMIT-30/);
    assert.match(text, /תקף לשבוע/);
    assert.match(text, new RegExp(expiry.customer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal(text.includes('בוט'), false);
    assert.match(text, /צוות קלומית/);
  });
});

describe('soft campaign target', () => {
  const env = { COUPON_CAMPAIGN_MAX_ISSUED: '10' };

  it('warns Mor once at 8 and still issues the coupon', async () => {
    const shopify = fakeShopify();
    const store = createMemoryCouponStore();
    await seedIssued(store, 7);
    const eighth = await runCoupon({ store, shopify, env });
    assert.equal(eighth.result.action, 'issued');
    assert.equal(eighth.result.code, 'LORIN-KLUMIT-30');
    assertEnglishCode(eighth.result.code);
    assert.equal(eighth.result.countLabel, '8/10');
    assert.match(eighth.customer[0], /היי לורין,/);
    assert.equal(eighth.customer[0].includes('שימו לב'), false);
    assert.equal(eighth.manager.length, 2);
    assert.match(eighth.manager[0], /^גרוק בוט:/);
    assert.match(eighth.manager[0], /8\/10/);
    assert.equal(eighth.manager[1], managerNotice(campaignAlertBody(8, 10)));
    assert.equal(
      eighth.manager[1],
      'גרוק בוט: שימו לב — הגענו כבר ל-8 מתוך 10 קופונים בקמפיין הוואטסאפ! לא עוצר ב-10 אוטומטית כדי לא לאבד לקוחות — רוצה להגדיל רשמית מעל 10 או לעצור כשנגיע ל-10?'
    );

    const ninth = await runCoupon({
      store,
      shopify,
      env,
      message: {
        senderPhone: '972501111112',
        chatJid: '972501111112@s.whatsapp.net',
        senderName: 'מור',
        text: 'אפשר קופון?',
      },
    });
    assert.equal(ninth.result.action, 'issued');
    assert.equal(ninth.result.code, 'MOR-KLUMIT-30');
    assert.equal(ninth.result.countLabel, '9/10');
    assert.equal(ninth.manager.length, 1);
    assert.match(ninth.manager[0], /9\/10/);
    assert.equal(ninth.manager[0].includes('שימו לב'), false);
  });

  it('keeps issuing at 10 and 11 and tells Mor the running count', async () => {
    const shopify = fakeShopify();
    const store = createMemoryCouponStore();
    await seedIssued(store, 9);
    const tenth = await runCoupon({
      store,
      shopify,
      env,
      message: { senderName: 'נועם', text: 'coupon please' },
    });
    assert.equal(tenth.result.action, 'issued');
    assert.equal(tenth.result.code, 'NOAM-KLUMIT-30');
    assertEnglishCode(tenth.result.code);
    assert.equal(tenth.result.countLabel, '10/10');
    assert.equal(tenth.manager.length, 1);
    assert.match(tenth.manager[0], /^גרוק בוט:/);
    assert.match(tenth.manager[0], /10\/10/);
    assert.equal(shopify.created.length, 1);

    const eleventh = await runCoupon({
      store,
      shopify,
      env,
      message: {
        senderPhone: '972501111113',
        chatJid: '972501111113@s.whatsapp.net',
        senderName: 'מיכל',
        text: 'אפשר הנחה',
      },
    });
    assert.equal(eleventh.result.action, 'issued');
    assert.equal(eleventh.result.code, 'MICHAL-KLUMIT-30');
    assertEnglishCode(eleventh.result.code);
    assert.equal(eleventh.result.countLabel, '11/10');
    assert.match(eleventh.manager[0], /^גרוק בוט:/);
    assert.match(eleventh.manager[0], /11\/10/);
    assert.match(eleventh.customer[0], /היי מיכל,/);
    assert.equal(eleventh.manager.length, 1);
    assert.equal(shopify.created.length, 2);
  });
});
