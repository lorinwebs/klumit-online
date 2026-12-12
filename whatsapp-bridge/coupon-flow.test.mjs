import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_TOTAL_DISCOUNT,
  NON_COMBINING,
  STORE_URL,
  WEEK_MS,
  buildBasicCodeDiscountInput,
  buildCouponCode,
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
  it('creates לורין-קלומית-30 for 7 days at 30% and tells Mor', async () => {
    const shopify = fakeShopify();
    const store = createMemoryCouponStore();
    for (const key of ['972501000001', '972501000002']) {
      await store.insert({
        customer_key: key,
        decision: 'issued',
        campaign_id: 'default',
        code: `${key}-קלומית-30`,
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
    assert.equal(result.code, 'לורין-קלומית-30');
    assert.equal(result.percentage, 0.3);
    assert.equal(result.startsAt, MESSAGE_AT.toISOString());
    assert.equal(result.endsAt, ENDS_AT.toISOString());
    assert.equal(new Date(result.endsAt).getTime() - new Date(result.startsAt).getTime(), WEEK_MS);
    assert.deepEqual(result.combinesWith, NON_COMBINING);
    assert.equal(result.countLabel, '3/10');

    const input = shopify.created[0];
    assert.equal(input.code, 'לורין-קלומית-30');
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
    assert.match(customer[0], /לורין-קלומית-30/);
    assert.match(customer[0], /30%/);
    assert.match(customer[0], /תקף לשבוע/);
    assert.match(customer[0], new RegExp(expiry.customer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(customer[0], new RegExp(expiry.date.replace(/\./g, '\\.')));
    assert.match(customer[0], new RegExp(STORE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

    assert.equal(manager.length, 1);
    assert.match(manager[0], /^גרוק בוט:/);
    assert.match(manager[0], /הונפק קופון אישי לורין-קלומית-30/);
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
    assert.equal(second.result.code, 'לורין-קלומית-30');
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
      code: 'לורין-קלומית-40',
      title: 'too high',
      percentage: 0.4,
      startsAt: MESSAGE_AT,
      endsAt: ENDS_AT,
    }));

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
    assert.equal(separateRun.result.code, 'לורין-קלומית-30');
    assert.equal(separate.created[0].customerGets.value.percentage, 0.3);
    assert.deepEqual(separate.created[0].combinesWith, NON_COMBINING);

    const stacked = fakeShopify({
      automatic: [{ active: true, siteWide: true, percentage: 0.2, combinesWithCode: true }],
    });
    const stackedRun = await runCoupon({ shopify: stacked });
    assert.equal(stackedRun.result.code, 'לורין-קלומית-10');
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
    assert.equal(first.result.code, 'לורין-קלומית-30');

    const second = await runCoupon({
      store,
      shopify,
      env,
      message: { text: 'אפשר שוב קופון?', messageAt: new Date(MESSAGE_AT.getTime() + 24 * 60 * 60 * 1000) },
    });
    assert.equal(second.result.action, 'reminded');
    assert.equal(second.result.code, 'לורין-קלומית-30');
    assert.equal(shopify.created.length, 1);
    assert.match(second.customer[0], /תקף לשבוע/);
    assert.match(second.customer[0], /לורין-קלומית-30/);
    assert.equal(second.customer[0].includes('בוט'), false);
    assert.match(second.manager[0], /^גרוק בוט:/);
    assert.match(second.manager[0], /לא הונפק קוד חדש/);
    assert.match(second.manager[0], /1\/10/);
    assert.equal(await store.countIssued('default'), 1);
  });

  it('appends a short suffix when Shopify already has that code', async () => {
    const shopify = fakeShopify({
      createCode(input) {
        if (input.code === 'לורין-קלומית-30') {
          return { ok: false, collision: true, message: 'Code must be unique' };
        }
        return { ok: true, id: 'gid://shopify/DiscountCodeNode/2' };
      },
    });
    const store = createMemoryCouponStore();
    await store.insert({
      customer_key: '972509999999',
      decision: 'issued',
      code: 'לורין-קלומית-30',
      percentage: 0.3,
      starts_at: MESSAGE_AT.toISOString(),
      ends_at: ENDS_AT.toISOString(),
      created_at: MESSAGE_AT.toISOString(),
    });
    const { result, customer, manager } = await runCoupon({ store, shopify });
    assert.equal(result.action, 'issued');
    assert.equal(result.code, 'לורין-קלומית-30-2');
    assert.match(customer[0], /לורין-קלומית-30-2/);
    assert.match(customer[0], /תקף לשבוע/);
    assert.equal(customer[0].includes('בוט'), false);
    assert.match(manager[0], /^גרוק בוט:/);
    assert.deepEqual(shopify.created[1].combinesWith, NON_COMBINING);
  });

  it('stops at the campaign cap and includes the running count for Mor', async () => {
    const shopify = fakeShopify();
    const store = createMemoryCouponStore();
    for (let i = 0; i < 10; i += 1) {
      await store.insert({
        customer_key: `9725000000${i}`,
        decision: 'issued',
        campaign_id: 'first-10',
        code: `name${i}-קלומית-30`,
        percentage: 0.3,
        starts_at: MESSAGE_AT.toISOString(),
        ends_at: ENDS_AT.toISOString(),
        created_at: MESSAGE_AT.toISOString(),
      });
    }
    const { result, customer, manager } = await runCoupon({
      store,
      shopify,
      env: { COUPON_CAMPAIGN_MAX_ISSUED: '10', COUPON_CAMPAIGN_ID: 'first-10' },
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
    assert.deepEqual(readCampaign({}), { max: null, id: null });
    assert.equal(countLabel(3, null), '');
    assert.equal(managerNotice('הונפק קופון אישי לורין-קלומית-30', '').startsWith('גרוק בוט:'), true);

    const shopify = fakeShopify();
    const store = createMemoryCouponStore();
    for (let i = 0; i < 10; i += 1) {
      await store.insert({
        customer_key: `other-${i}`,
        decision: 'issued',
        campaign_id: 'default',
        code: `other${i}-קלומית-30`,
        percentage: 0.3,
        starts_at: MESSAGE_AT.toISOString(),
        ends_at: ENDS_AT.toISOString(),
        created_at: MESSAGE_AT.toISOString(),
      });
    }
    const { result, manager } = await runCoupon({ store, shopify, env: {} });
    assert.equal(result.action, 'issued');
    assert.equal(result.code, 'לורין-קלומית-30');
    assert.equal(/\d+\/\d+/.test(manager[0]), false);
    assert.match(manager[0], /^גרוק בוט:/);
  });
});

describe('name cleanup and shopify error codes', () => {
  it('keeps Hebrew and Latin letters and drops the rest', () => {
    assert.equal(sanitizeCouponName('  לורין  '), 'לורין');
    assert.equal(extractCouponName('לורין חייט'), 'לורין');
    assert.equal(extractCouponName('  Mary Ann '), 'Mary');
    assert.equal(extractCouponName('קוראים לי לורין'), 'לורין');
    assert.equal(extractCouponName('😀'), null);
    assert.equal(extractCouponName('בוט'), null);
    assert.equal(buildCouponCode('לורין', 0.3), 'לורין-קלומית-30');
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
      code: 'לורין-קלומית-30',
      shown: 30,
      endsAt: ENDS_AT,
    });
    const expiry = formatExpiry(ENDS_AT);
    assert.match(text, /תקף לשבוע/);
    assert.match(text, new RegExp(expiry.customer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal(text.includes('בוט'), false);
    assert.match(text, /צוות קלומית/);
  });
});
