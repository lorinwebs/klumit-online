import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isHomepageBag } from './product-search';
import { selectHomepageBags } from './homepage-products';
import type { CatalogProduct } from './products-server';

function product(
  partial: Partial<CatalogProduct> & Pick<CatalogProduct, 'id' | 'title' | 'productType'>
): CatalogProduct {
  return {
    handle: partial.handle ?? partial.id,
    vendor: 'Renato Angi',
    tags: [],
    createdAt: '2026-12-01T00:00:00Z',
    priceRange: { minVariantPrice: { amount: '1000.00', currencyCode: 'ILS' } },
    images: { edges: [] },
    variants: { edges: [{ node: { id: `${partial.id}-v`, title: 'Default', availableForSale: true } }] },
    ...partial,
  };
}

describe('isHomepageBag', () => {
  it('keeps bags by productType, Hebrew title, and bag type tags', () => {
    assert.equal(isHomepageBag({ title: 'תיק כתף מעור', productType: 'Bag' }), true);
    assert.equal(isHomepageBag({ title: 'Leather tote', productType: '' }), true);
    assert.equal(
      isHomepageBag({ title: 'Everyday carry', productType: '', tags: ['type:backpack'] }),
      true
    );
  });

  it('drops wallets, cardholders, belts, and other accessories', () => {
    assert.equal(
      isHomepageBag({ title: 'ארנק עור גדול לגבר', productType: 'wallet' }),
      false
    );
    assert.equal(
      isHomepageBag({
        title: 'מחזיק כרטיסים Mario Valentino – חום כהה',
        productType: 'wallet',
      }),
      false
    );
    assert.equal(
      isHomepageBag({ title: 'Card holder', productType: '', tags: ['cardholder'] }),
      false
    );
    assert.equal(isHomepageBag({ title: 'חגורה לאישה', productType: 'Belt' }), false);
    assert.equal(isHomepageBag({ title: 'Key ring', productType: 'Accessory' }), false);
  });
});

describe('selectHomepageBags', () => {
  it('keeps only bags, fills from the catalog when needed, and sorts by price descending', () => {
    const collection = [
      product({
        id: 'wallet',
        title: 'ארנק עור',
        productType: 'wallet',
        priceRange: { minVariantPrice: { amount: '420.00', currencyCode: 'ILS' } },
      }),
      product({
        id: 'cheap-bag',
        title: 'תיק יד קטן',
        productType: 'Bag',
        priceRange: { minVariantPrice: { amount: '890.00', currencyCode: 'ILS' } },
      }),
      product({
        id: 'cardholder',
        title: 'מחזיק כרטיסים',
        productType: 'wallet',
        priceRange: { minVariantPrice: { amount: '200.00', currencyCode: 'ILS' } },
      }),
    ];
    const catalog = [
      product({
        id: 'expensive-bag',
        title: 'תיק כתף יקר',
        productType: 'Bag',
        priceRange: { minVariantPrice: { amount: '1990.00', currencyCode: 'ILS' } },
      }),
      product({
        id: 'belt',
        title: 'חגורה',
        productType: 'Belt',
        priceRange: { minVariantPrice: { amount: '300.00', currencyCode: 'ILS' } },
      }),
    ];

    const selected = selectHomepageBags(collection, catalog, 2);
    assert.deepEqual(
      selected.map((item) => item.id),
      ['expensive-bag', 'cheap-bag']
    );
  });
});
