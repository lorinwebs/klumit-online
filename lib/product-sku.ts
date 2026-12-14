/** A Shopify variant SKU with surrounding whitespace removed, or null when missing. */
export function variantSku(variant: { sku?: string | null } | null | undefined): string | null {
  const sku = variant?.sku?.trim();
  return sku ? sku : null;
}

/**
 * Model number shown on a product page.
 * Uses the selected variant's SKU. When that variant has none, uses the first
 * variant that has one. Returns null when no variant has a SKU.
 */
export function resolveModelSku(
  variants: ReadonlyArray<{ sku?: string | null }>,
  selected?: { sku?: string | null } | null
): string | null {
  const selectedSku = variantSku(selected);
  if (selectedSku) return selectedSku;

  for (const variant of variants) {
    const sku = variantSku(variant);
    if (sku) return sku;
  }
  return null;
}
