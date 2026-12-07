import { isPromotionActive, promotionPrice } from '@/lib/site-promotion';

/** Minimal product shape needed for sale detection (catalog grid + server fetch). */
export interface SaleCheckProduct {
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

/**
 * A product's sale price: its Shopify compare-at markdown, with the store-wide sale
 * (lib/site-promotion) on top while it runs.
 */
export function getSaleInfo(product: SaleCheckProduct) {
  const price = parseFloat(product.priceRange.minVariantPrice.amount);
  const compareAt = parseFloat(product.compareAtPriceRange?.minVariantPrice?.amount || '0');
  const variantCompare = product.variants?.edges
    .map((e) => parseFloat(e.node.compareAtPrice?.amount || '0'))
    .find((v) => v > price);
  const markedDownFrom =
    compareAt > price ? compareAt : variantCompare && variantCompare > price ? variantCompare : 0;

  if (isPromotionActive() && price > 0) {
    const original = markedDownFrom || price;
    const salePrice = promotionPrice(price);
    return { original, percent: Math.round(((original - salePrice) / original) * 100), price: salePrice };
  }

  const original = markedDownFrom;
  if (!original || original <= price) return null;
  const percent = Math.round(((original - price) / original) * 100);
  if (percent <= 0) return null;
  return { original, percent, price };
}
