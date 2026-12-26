import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getSaleInfo } from './product-sale';

const DURING_NEW_YEAR = Date.parse('2026-12-20T12:00:00+02:00');
const DURING_VALENTINO = Date.parse('2026-12-14T12:00:00+02:00');

function product(vendor: string, price: string, compareAt?: string) {
  return {
    vendor,
    priceRange: { minVariantPrice: { amount: price } },
    compareAtPriceRange: compareAt
      ? { minVariantPrice: { amount: compareAt } }
      : undefined,
  };
}

describe('catalog sale info during the New Year sale', () => {
  it('prices Mario Valentino at 30% off the catalog price, not 20%', () => {
    const sale = getSaleInfo(product('Mario Valentino', '200'), DURING_NEW_YEAR);
    assert.ok(sale);
    assert.equal(sale.percent, 30);
    assert.equal(sale.original, 200);
    assert.equal(sale.price, 140);
  });

  it('exports the approved sale window and stops at midnight on 1 January', () => {
    const beforeEnd = getSaleInfo(product('Mario Valentino', '590'), Date.parse('2026-12-31T23:59:59+02:00'));
    assert.equal(beforeEnd?.price, 413);
    assert.equal(beforeEnd?.endsAt, '2026-12-31T23:59:59+02:00');
    assert.equal(getSaleInfo(product('Mario Valentino', '590'), Date.parse('2027-01-01T00:00:00+02:00')), null);
  });

  it('gives other brands the same 30%', () => {
    const sale = getSaleInfo(product('Renato Angi', '200'), DURING_NEW_YEAR);
    assert.ok(sale);
    assert.equal(sale.percent, 30);
    assert.equal(sale.price, 140);
  });

  it('does not stack a compare-at markdown on top of the 30% site sale', () => {
    const sale = getSaleInfo(product('Mario Valentino', '200', '250'), DURING_NEW_YEAR);
    assert.ok(sale);
    assert.equal(sale.percent, 30);
    assert.equal(sale.original, 200);
    assert.equal(sale.price, 140);
    assert.ok(sale.percent <= 30);
  });
});

describe('catalog sale info during the Mario Valentino sale', () => {
  it('still applied 20% only to Mario Valentino before the New Year sale', () => {
    const valentino = getSaleInfo(product('Mario Valentino', '200'), DURING_VALENTINO);
    const other = getSaleInfo(product('Renato Angi', '200'), DURING_VALENTINO);
    assert.equal(valentino?.percent, 20);
    assert.equal(valentino?.price, 160);
    assert.equal(other, null);
  });
});
