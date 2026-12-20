import { MAX_DISCOUNT_PERCENT, discountedPrice, promotionForVendor } from '@/lib/site-promotion';

/** Minimal product shape needed for sale detection (catalog grid + server fetch). */
export interface SaleCheckProduct {
  vendor?: string | null;
  priceRange: {
    minVariantPrice: {
      amount: string;
      currencyCode?: string;
    };
  };
  compareAtPriceRange?: {
    minVariantPrice: {
      amount: string;
      currencyCode?: string;
    };
  };
  variants?: {
    edges: Array<{
      node: {
        compareAtPrice?: { amount: string; currencyCode?: string } | null;
      };
    }>;
  };
}

export interface SaleInfo {
  original: number;
  percent: number;
  price: number;
  /** Set when the price comes from a scheduled site promotion, for the merchant feed. */
  startsAt?: string;
  endsAt?: string;
}

/**
 * A product's sale price: a scheduled site promotion when that product's vendor
 * is included, otherwise its Shopify compare-at markdown. A promotion is taken
 * off the catalog price only, so a leftover compare-at cannot push the advertised
 * discount past {@link MAX_DISCOUNT_PERCENT}.
 */
export function getSaleInfo(product: SaleCheckProduct, now: number = Date.now()): SaleInfo | null {
  const price = parseFloat(product.priceRange.minVariantPrice.amount);
  const compareAt = parseFloat(product.compareAtPriceRange?.minVariantPrice?.amount || '0');
  const variantCompare = product.variants?.edges
    .map((e) => parseFloat(e.node.compareAtPrice?.amount || '0'))
    .find((v) => v > price);
  const markedDownFrom =
    compareAt > price ? compareAt : variantCompare && variantCompare > price ? variantCompare : 0;

  const promotion = promotionForVendor(product.vendor, now);
  if (promotion && price > 0) {
    const percent = Math.min(MAX_DISCOUNT_PERCENT, promotion.percent);
    return {
      original: price,
      percent,
      price: discountedPrice(price, percent),
      startsAt: promotion.startsAt,
      endsAt: promotion.endsAt,
    };
  }

  const original = markedDownFrom;
  if (!original || original <= price) return null;
  const percent = Math.round(((original - price) / original) * 100);
  if (percent <= 0) return null;
  return { original, percent, price };
}
