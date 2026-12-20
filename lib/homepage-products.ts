import { isHomepageBag } from '@/lib/product-search';
import { getSaleInfo } from '@/lib/product-sale';
import type { CatalogProduct } from '@/lib/products-server';

/** Matches HomeProductSection: three desktop rows of four. */
export const HOMEPAGE_BAG_GRID_COUNT = 12;

function homepageDisplayPrice(product: CatalogProduct): number {
  const sale = getSaleInfo(product);
  if (sale) return sale.price;
  return parseFloat(product.priceRange.minVariantPrice.amount) || 0;
}

/**
 * Bags for the homepage "חדש באתר" grid: collection bags first, catalog bags
 * only when the collection cannot fill the grid, then highest displayed price first.
 * Sold-out items are already removed by the collection/catalog fetches.
 */
export function selectHomepageBags(
  collectionProducts: CatalogProduct[],
  catalogProducts: CatalogProduct[] = [],
  minCount: number = HOMEPAGE_BAG_GRID_COUNT
): CatalogProduct[] {
  const selected: CatalogProduct[] = [];
  const seen = new Set<string>();

  for (const product of collectionProducts) {
    if (!isHomepageBag(product) || seen.has(product.id)) continue;
    selected.push(product);
    seen.add(product.id);
  }

  if (selected.length < minCount) {
    for (const product of catalogProducts) {
      if (selected.length >= minCount) break;
      if (!isHomepageBag(product) || seen.has(product.id)) continue;
      selected.push(product);
      seen.add(product.id);
    }
  }

  return selected.sort((a, b) => {
    const priceDiff = homepageDisplayPrice(b) - homepageDisplayPrice(a);
    if (priceDiff !== 0) return priceDiff;
    return a.title.localeCompare(b.title, 'he');
  });
}
