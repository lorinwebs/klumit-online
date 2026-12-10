import {
  shopifyClient,
  PRODUCTS_LIST_QUERY,
  COLLECTION_PRODUCTS_LIST_QUERY,
  getCategorySearchQuery,
} from '@/lib/shopify';
import { getSaleInfo } from '@/lib/product-sale';
import { isProductSoldOut } from '@/lib/product-availability';
import { matchesCatalogCategory, type CatalogCategory } from '@/lib/product-search';
import type { SubcategoryPage } from '@/lib/category-pages';

/** Catalog product shape returned by PRODUCTS_LIST_QUERY */
export interface CatalogProduct {
  id: string;
  title: string;
  handle: string;
  vendor: string;
  productType: string;
  tags: string[];
  createdAt: string;
  priceRange: {
    minVariantPrice: {
      amount: string;
      currencyCode: string;
    };
  };
  compareAtPriceRange?: {
    minVariantPrice: {
      amount: string;
      currencyCode: string;
    };
  };
  images: {
    edges: Array<{
      node: {
        url: string;
        altText: string | null;
      };
    }>;
  };
  variants?: {
    edges: Array<{
      node: {
        id: string;
        title: string;
        availableForSale: boolean;
        price?: { amount: string; currencyCode: string };
        compareAtPrice?: { amount: string; currencyCode: string } | null;
        selectedOptions?: Array<{ name: string; value: string }>;
      };
    }>;
  };
}

/**
 * Server-side catalog fetch — same filtering as MytheresaGrid's client useEffect.
 * Used so homepage and /products ship real /products/{handle} links in HTML.
 */
export async function fetchCatalogProducts(
  category: CatalogCategory = 'all',
  maxProducts?: number
): Promise<CatalogProduct[]> {
  const searchQuery = getCategorySearchQuery(category);
  const first =
    typeof maxProducts === 'number' && category === 'ss26'
      ? Math.min(Math.max(maxProducts + 4, 12), 24)
      : 100;

  try {
    const data = await shopifyClient.request<{
      products: { edges: Array<{ node: CatalogProduct }> };
    }>(PRODUCTS_LIST_QUERY, {
      first,
      query: searchQuery,
      sortKey: 'CREATED_AT',
      reverse: true,
    });

    let allProducts = data.products.edges
      .map((edge) => edge.node)
      .filter((product) => !isProductSoldOut(product));

    if (category === 'sale') {
      allProducts = allProducts.filter((product) => getSaleInfo(product) !== null);
    }

    if (category === 'bags' || category === 'wallets' || category === 'belts') {
      allProducts = allProducts.filter((product) => matchesCatalogCategory(product, category));
    }

    if (typeof maxProducts === 'number') {
      allProducts = allProducts.slice(0, maxProducts);
    }

    return allProducts;
  } catch (error) {
    console.error('Error fetching catalog products:', error);
    return [];
  }
}

/** The products a sub-category page lists, chosen by the Shopify tags in its definition. */
export function matchesSubcategory(product: Parameters<typeof matchesCatalogCategory>[0], page: SubcategoryPage) {
  const tags = new Set((product.tags ?? []).map((tag) => tag.toLowerCase()));
  return (
    page.categories.some((category) => matchesCatalogCategory(product, category)) &&
    page.tags.every((tag) => tags.has(tag)) &&
    !(page.excludeTags ?? []).some((tag) => tags.has(tag))
  );
}

export function filterSubcategoryProducts(products: CatalogProduct[], page: SubcategoryPage) {
  return products.filter((product) => matchesSubcategory(product, page));
}

export async function fetchSubcategoryProducts(page: SubcategoryPage): Promise<CatalogProduct[]> {
  return filterSubcategoryProducts(await fetchCatalogProducts('all'), page);
}

/** Whether the sale tab would list anything; the sale nav links and sitemap entry hide when it wouldn't. */
export async function hasSaleProducts(): Promise<boolean> {
  const saleProducts = await fetchCatalogProducts('sale');
  return saleProducts.length > 0;
}

/** Server-side fetch of one collection, in its Shopify admin order — same as MytheresaGrid's collectionHandle. */
export async function fetchCollectionProducts(handle: string): Promise<CatalogProduct[]> {
  try {
    const data = await shopifyClient.request<{
      collection: { products: { edges: Array<{ node: CatalogProduct }> } } | null;
    }>(COLLECTION_PRODUCTS_LIST_QUERY, { handle, first: 100 });

    return (data.collection?.products.edges ?? [])
      .map((edge) => edge.node)
      .filter((product) => !isProductSoldOut(product));
  } catch (error) {
    console.error('Error fetching collection products:', error);
    return [];
  }
}
