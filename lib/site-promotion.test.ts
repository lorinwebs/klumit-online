import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAX_DISCOUNT_PERCENT,
  discountedPrice,
  isSiteWidePromotionActive,
  lineDiscountPercents,
  planCheckoutDiscounts,
  priceCartLines,
  promotionForVendor,
  sumLineMoney,
} from './site-promotion';

const DURING_HANUKKAH = Date.parse('2026-12-08T12:00:00+02:00');
const AFTER_HANUKKAH = Date.parse('2026-12-14T12:00:00+02:00');
const VALENTINO_END = Date.parse('2026-12-31T23:59:59+02:00');
const AFTER_VALENTINO = Date.parse('2027-01-01T00:00:00+02:00');

describe('Hanukkah 2026', () => {
  it('was 20% off every vendor, and it is over', () => {
    assert.equal(promotionForVendor('Renato Angi', DURING_HANUKKAH)?.id, 'hanukkah-2026');
    assert.equal(promotionForVendor('Mario Valentino', DURING_HANUKKAH)?.percent, 20);
    assert.equal(discountedPrice(200, 20), 160);
    assert.equal(isSiteWidePromotionActive(DURING_HANUKKAH), true);
    assert.equal(promotionForVendor('Mario Valentino', AFTER_HANUKKAH)?.id, 'mario-valentino-dec-2026');
    assert.equal(promotionForVendor('Renato Angi', AFTER_HANUKKAH), null);
    assert.equal(isSiteWidePromotionActive(AFTER_HANUKKAH), false);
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
  it('prices a ₪200 card holder at ₪160 and leaves other brands alone', () => {
    const [valentino, other] = priceCartLines(
      [
        { unitPrice: 200, quantity: 1, vendor: 'Mario Valentino' },
        { unitPrice: 200, quantity: 1, vendor: 'Renato Angi' },
      ],
      0,
      AFTER_HANUKKAH
    );
    assert.equal(valentino.payableUnit, 160);
    assert.equal(valentino.salePercent, 20);
    assert.equal(other.payableUnit, 200);
    assert.equal(other.totalPercent, 0);
  });

  it('matches the vendor with different case and spacing', () => {
    assert.equal(promotionForVendor('  mario   valentino ', AFTER_HANUKKAH)?.percent, 20);
    assert.equal(promotionForVendor('Valentino', AFTER_HANUKKAH), null);
    assert.equal(promotionForVendor(null, AFTER_HANUKKAH), null);
  });

  it('is active through 31 Dec 2026 23:59:59 Israel time and not after', () => {
    assert.equal(promotionForVendor('Mario Valentino', VALENTINO_END)?.percent, 20);
    assert.equal(promotionForVendor('Mario Valentino', AFTER_VALENTINO), null);
    assert.equal(discountedPrice(200, promotionForVendor('Mario Valentino', VALENTINO_END)!.percent), 160);
  });

  it('does not stack a 30% coupon onto the 20%', () => {
    const [valentino, other] = priceCartLines(
      [
        { unitPrice: 200, quantity: 2, vendor: 'Mario Valentino' },
        { unitPrice: 100, quantity: 1, vendor: 'Biasia' },
      ],
      30,
      AFTER_HANUKKAH
    );
    assert.equal(valentino.totalPercent, 20);
    assert.equal(valentino.couponPercent, 0);
    assert.equal(valentino.payableUnit, 160);
    assert.equal(other.totalPercent, 30);
    assert.equal(other.payableUnit, 70);
    assert.ok(valentino.totalPercent <= MAX_DISCOUNT_PERCENT);
    assert.ok(other.totalPercent <= MAX_DISCOUNT_PERCENT);

    const payable = sumLineMoney([valentino, other], (line) => line.payableUnit);
    const catalog = sumLineMoney([valentino, other], (line) => line.unitPrice);
    assert.equal(catalog, 500);
    assert.equal(payable, 390);
  });
});

describe('30% cap', () => {
  it('keeps a non-combining sale and ignores the coupon on that line', () => {
    assert.deepEqual(lineDiscountPercents(20, 30, false), {
      salePercent: 20,
      couponPercent: 0,
      totalPercent: 20,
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
  });
});

describe('draft order plan', () => {
  const valentino = { variantId: 'gid://shopify/ProductVariant/1', quantity: 1, vendor: 'Mario Valentino' };
  const other = { variantId: 'gid://shopify/ProductVariant/2', quantity: 1, vendor: 'Renato Angi' };

  it('charges the 20% itself and does not also accept the Shopify automatic discount', () => {
    const plan = planCheckoutDiscounts({
      lines: [valentino],
      hasDiscountCode: false,
      couponPercent: null,
      now: AFTER_HANUKKAH,
    });
    assert.equal(plan.acceptAutomaticDiscounts, false);
    assert.equal(plan.passDiscountCode, false);
    assert.equal(plan.lines[0].totalPercent, 20);
    assert.equal(plan.lines[0].discountTitle, 'הנחת Mario Valentino 20%');
  });

  it('drops a coupon on a Valentino-only order so 30% cannot replace or stack on 20%', () => {
    const plan = planCheckoutDiscounts({
      lines: [valentino],
      hasDiscountCode: true,
      couponPercent: 30,
      couponCode: 'LORIN-KLUMIT-30',
      now: AFTER_HANUKKAH,
    });
    assert.equal(plan.passDiscountCode, false);
    assert.equal(plan.acceptAutomaticDiscounts, false);
    assert.equal(plan.lines[0].totalPercent, 20);
  });

  it('keeps a coupon on other products in a mixed cart and caps every line at 30%', () => {
    const plan = planCheckoutDiscounts({
      lines: [valentino, other],
      hasDiscountCode: true,
      couponPercent: 30,
      couponCode: 'MICHAL25',
      now: AFTER_HANUKKAH,
    });
    assert.equal(plan.passDiscountCode, false);
    assert.equal(plan.acceptAutomaticDiscounts, false);
    assert.equal(plan.lines[0].totalPercent, 20);
    assert.equal(plan.lines[1].totalPercent, 30);
    assert.equal(plan.lines[1].discountTitle, 'קופון MICHAL25');
    assert.ok(plan.lines.every((line) => line.totalPercent <= MAX_DISCOUNT_PERCENT));
  });

  it('leaves a cart with no sale items on the normal coupon path', () => {
    const plan = planCheckoutDiscounts({
      lines: [other],
      hasDiscountCode: true,
      couponPercent: 25,
      couponCode: 'MICHAL25',
      now: AFTER_HANUKKAH,
    });
    assert.equal(plan.acceptAutomaticDiscounts, true);
    assert.equal(plan.passDiscountCode, true);
    assert.equal(plan.lines[0].totalPercent, 0);
  });
});
