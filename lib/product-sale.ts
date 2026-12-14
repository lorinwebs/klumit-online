import { discountedPrice, promotionForVendor } from '@/lib/site-promotion';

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
 * A product's sale price: its Shopify compare-at markdown, with a scheduled
 * site promotion (lib/site-promotion) on top when that product's vendor is included.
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
    const original = markedDownFrom || price;
    const salePrice = discountedPrice(price, promotion.percent);
    return {
      original,
      percent: Math.round(((original - salePrice) / original) * 100),
      price: salePrice,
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
