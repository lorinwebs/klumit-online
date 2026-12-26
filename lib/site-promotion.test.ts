import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_DISCOUNT_PERCENT,
  SITE_PROMOTIONS,
  activeAnnouncedPromotion,
  discountedPrice,
  isSiteWidePromotionActive,
  lineDiscountPercents,
  planCheckoutDiscounts,
  priceCartLines,
  promotionForVendor,
  sumLineMoney,
} from './site-promotion';

const DURING_HANUKKAH = Date.parse('2026-12-08T12:00:00+02:00');
const DURING_VALENTINO = Date.parse('2026-12-14T12:00:00+02:00');
const VALENTINO_END = Date.parse('2026-12-19T23:59:59+02:00');
const NEW_YEAR_START = Date.parse('2026-12-20T00:00:00+02:00');
const DURING_NEW_YEAR = Date.parse('2026-12-20T12:00:00+02:00');
const NEW_YEAR_END = Date.parse('2026-12-31T23:59:59+02:00');
const AFTER_NEW_YEAR = Date.parse('2027-01-01T00:00:00+02:00');

describe('Hanukkah 2026', () => {
  it('was 20% off every vendor, and it is over', () => {
    assert.equal(promotionForVendor('Renato Angi', DURING_HANUKKAH)?.id, 'hanukkah-2026');
    assert.equal(promotionForVendor('Mario Valentino', DURING_HANUKKAH)?.percent, 20);
    assert.equal(discountedPrice(200, 20), 160);
    assert.equal(isSiteWidePromotionActive(DURING_HANUKKAH), true);
    assert.equal(promotionForVendor('Mario Valentino', DURING_VALENTINO)?.id, 'mario-valentino-dec-2026');
    assert.equal(promotionForVendor('Renato Angi', DURING_VALENTINO), null);
    assert.equal(isSiteWidePromotionActive(DURING_VALENTINO), false);
  });

  it('did not stack a coupon on top of the 20%', () => {
    const priced = priceCartLines(
      [{ unitPrice: 200, quantity: 1, vendor: 'Renato Angi' }],
      30,
      DURING_HANUKKAH
    );
    assert.equal(priced[0].totalPercent, 20);
    assert.equal(priced[0].couponPercent, 0);
    assert.equal(priced[0].payableUnit, 160);
  });
});

describe('Mario Valentino sale', () => {
  it('priced a ₪200 card holder at ₪160 and left other brands alone', () => {
    const [valentino, other] = priceCartLines(
      [
        { unitPrice: 200, quantity: 1, vendor: 'Mario Valentino' },
        { unitPrice: 200, quantity: 1, vendor: 'Renato Angi' },
      ],
      0,
      DURING_VALENTINO
    );
    assert.equal(valentino.payableUnit, 160);
    assert.equal(valentino.salePercent, 20);
    assert.equal(other.payableUnit, 200);
    assert.equal(other.totalPercent, 0);
  });

  it('matched the vendor with different case and spacing', () => {
    assert.equal(promotionForVendor('  mario   valentino ', DURING_VALENTINO)?.percent, 20);
    assert.equal(promotionForVendor('Valentino', DURING_VALENTINO), null);
    assert.equal(promotionForVendor(null, DURING_VALENTINO), null);
  });

  it('ended on 19 Dec 2026 23:59:59 Israel time, before the New Year sale', () => {
    assert.equal(promotionForVendor('Mario Valentino', VALENTINO_END)?.percent, 20);
    assert.equal(promotionForVendor('Mario Valentino', NEW_YEAR_START)?.id, 'new-year-2027');
    assert.equal(promotionForVendor('Mario Valentino', NEW_YEAR_START)?.percent, 30);
  });
});

describe('New Year 2027 site-wide sale', () => {
  const promo = SITE_PROMOTIONS.find((item) => item.id === 'new-year-2027');

  it('is configured as a 30% site-wide sale that does not combine with coupons', () => {
    assert.ok(promo);
    assert.equal(promo.percent, 30);
    assert.equal(promo.startsAt, '2026-12-20T00:00:00+02:00');
    assert.equal(promo.endsAt, '2026-12-31T23:59:59+02:00');
    assert.equal(promo.lastDay, '31.12');
    assert.equal(promo.href, '/products?tab=all');
    assert.equal(promo.combinesWithCoupons, false);
    assert.equal(promo.vendors, undefined);
    assert.equal(promo.announcement.he, 'הנחה לכבוד השנה האזרחית החדשה 30% על כל האתר');
    assert.equal(promo.announcement.en, 'New Year Sale — 30% off site-wide');
    assert.equal(promo.announcement.ru, 'Новогодняя скидка 30% на весь сайт');
  });

  it('gives every vendor, including Mario Valentino, the same 30% and never 20%', () => {
    assert.equal(isSiteWidePromotionActive(DURING_NEW_YEAR), true);
    assert.equal(activeAnnouncedPromotion(DURING_NEW_YEAR)?.id, 'new-year-2027');
    assert.equal(promotionForVendor('Mario Valentino', DURING_NEW_YEAR)?.id, 'new-year-2027');
    assert.equal(promotionForVendor('Renato Angi', DURING_NEW_YEAR)?.percent, 30);
    assert.equal(promotionForVendor('Biasia', DURING_NEW_YEAR)?.percent, 30);
    assert.equal(promotionForVendor(null, DURING_NEW_YEAR)?.percent, 30);
    assert.notEqual(promotionForVendor('Mario Valentino', DURING_NEW_YEAR)?.percent, 20);

    const [valentino, other] = priceCartLines(
      [
        { unitPrice: 200, quantity: 1, vendor: 'Mario Valentino' },
        { unitPrice: 200, quantity: 1, vendor: 'Renato Angi' },
      ],
      0,
      DURING_NEW_YEAR
    );
    assert.equal(valentino.payableUnit, 140);
    assert.equal(valentino.salePercent, 30);
    assert.equal(other.payableUnit, 140);
    assert.equal(other.salePercent, 30);
    assert.ok(valentino.totalPercent <= MAX_DISCOUNT_PERCENT);
    assert.ok(other.totalPercent <= MAX_DISCOUNT_PERCENT);
  });

  it('is active through 31 Dec 2026 23:59:59 Israel time and not after', () => {
    assert.equal(promotionForVendor('Renato Angi', NEW_YEAR_START)?.percent, 30);
    assert.equal(promotionForVendor('Mario Valentino', NEW_YEAR_END)?.percent, 30);
    assert.equal(promotionForVendor('Renato Angi', AFTER_NEW_YEAR), null);
    assert.equal(promotionForVendor('Mario Valentino', AFTER_NEW_YEAR), null);
    assert.equal(isSiteWidePromotionActive(AFTER_NEW_YEAR), false);
    assert.equal(activeAnnouncedPromotion(AFTER_NEW_YEAR), null);
    assert.equal(priceCartLines([{ unitPrice: 200, quantity: 1 }], 0, NEW_YEAR_END)[0].payableUnit, 140);
    assert.equal(priceCartLines([{ unitPrice: 200, quantity: 1 }], 0, AFTER_NEW_YEAR)[0].payableUnit, 200);
    assert.equal(discountedPrice(200, 30), 140);
  });

  it('does not stack a 30% coupon on top of the 30% sale', () => {
    const [valentino, other] = priceCartLines(
      [
        { unitPrice: 200, quantity: 2, vendor: 'Mario Valentino' },
        { unitPrice: 100, quantity: 1, vendor: 'Biasia' },
      ],
      30,
      DURING_NEW_YEAR
    );
    assert.equal(valentino.totalPercent, 30);
    assert.equal(valentino.couponPercent, 0);
    assert.equal(valentino.payableUnit, 140);
    assert.equal(other.totalPercent, 30);
    assert.equal(other.couponPercent, 0);
    assert.equal(other.payableUnit, 70);
    assert.ok(valentino.totalPercent <= MAX_DISCOUNT_PERCENT);
    assert.ok(other.totalPercent <= MAX_DISCOUNT_PERCENT);

    const payable = sumLineMoney([valentino, other], (line) => line.payableUnit);
    const catalog = sumLineMoney([valentino, other], (line) => line.unitPrice);
    assert.equal(catalog, 500);
    assert.equal(payable, 350);
  });
});

describe('30% cap', () => {
  it('keeps a non-combining sale and ignores the coupon on that line', () => {
    assert.deepEqual(lineDiscountPercents(20, 30, false), {
      salePercent: 20,
      couponPercent: 0,
      totalPercent: 20,
    });
    assert.deepEqual(lineDiscountPercents(30, 30, false), {
      salePercent: 30,
      couponPercent: 0,
      totalPercent: 30,
    });
  });

  it('lets a combining coupon fill only the room left under 30%', () => {
    assert.deepEqual(lineDiscountPercents(20, 30, true), {
      salePercent: 20,
      couponPercent: 10,
      totalPercent: 30,
    });
    assert.deepEqual(lineDiscountPercents(20, 25, true), {
      salePercent: 20,
      couponPercent: 10,
      totalPercent: 30,
    });
    assert.deepEqual(lineDiscountPercents(0, 40, true), {
      salePercent: 0,
      couponPercent: 30,
      totalPercent: 30,
    });
    assert.deepEqual(lineDiscountPercents(30, 10, true), {
      salePercent: 30,
      couponPercent: 0,
      totalPercent: 30,
    });
  });
});

describe('draft order plan', () => {
  const valentino = { variantId: 'gid://shopify/ProductVariant/1', quantity: 1, vendor: 'Mario Valentino' };
  const other = { variantId: 'gid://shopify/ProductVariant/2', quantity: 1, vendor: 'Renato Angi' };

  it('charged the Valentino 20% itself while that sale was running', () => {
    const plan = planCheckoutDiscounts({
      lines: [valentino],
      hasDiscountCode: false,
      couponPercent: null,
      now: DURING_VALENTINO,
    });
    assert.equal(plan.acceptAutomaticDiscounts, false);
    assert.equal(plan.passDiscountCode, false);
    assert.equal(plan.lines[0].totalPercent, 20);
    assert.equal(plan.lines[0].discountTitle, 'הנחת Mario Valentino 20%');
  });

  it('charges the New Year 30% itself and does not also accept a Shopify automatic discount', () => {
    const plan = planCheckoutDiscounts({
      lines: [valentino, other],
      hasDiscountCode: false,
      couponPercent: null,
      now: DURING_NEW_YEAR,
    });
    assert.equal(plan.acceptAutomaticDiscounts, false);
    assert.equal(plan.passDiscountCode, false);
    assert.equal(plan.lines[0].totalPercent, 30);
    assert.equal(plan.lines[1].totalPercent, 30);
    assert.equal(plan.lines[0].discountTitle, 'הנחת שנה אזרחית חדשה 30%');
    assert.equal(plan.lines[1].discountTitle, 'הנחת שנה אזרחית חדשה 30%');
    assert.ok(plan.lines.every((line) => line.totalPercent <= MAX_DISCOUNT_PERCENT));
  });

  it('drops a coupon on a New Year order so 30% cannot stack or be replaced', () => {
    const plan = planCheckoutDiscounts({
      lines: [valentino, other],
      hasDiscountCode: true,
      couponPercent: 30,
      couponCode: 'LORIN-KLUMIT-30',
      now: DURING_NEW_YEAR,
    });
    assert.equal(plan.passDiscountCode, false);
    assert.equal(plan.acceptAutomaticDiscounts, false);
    assert.equal(plan.lines[0].totalPercent, 30);
    assert.equal(plan.lines[1].totalPercent, 30);
    assert.ok(plan.lines.every((line) => line.totalPercent <= MAX_DISCOUNT_PERCENT));
  });

  it('leaves a cart with no sale items on the normal coupon path after the sale ends', () => {
    const plan = planCheckoutDiscounts({
      lines: [other],
      hasDiscountCode: true,
      couponPercent: 25,
      couponCode: 'MICHAL25',
      now: AFTER_NEW_YEAR,
    });
    assert.equal(plan.acceptAutomaticDiscounts, true);
    assert.equal(plan.passDiscountCode, true);
    assert.equal(plan.lines[0].totalPercent, 0);
  });
});
