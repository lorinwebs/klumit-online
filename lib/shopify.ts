import { GraphQLClient } from 'graphql-request';

/**
 * הגדרת Storefront API:
 * 
 * 1. ב-Shopify Admin: Settings > Apps and sales channels > Develop apps
 * 2. צור אפליקציה חדשה והפעל Storefront API
 * 3. הפעל הרשאות: unauthenticated_read_product_listings, unauthenticated_write_checkouts,
 *    unauthenticated_read_content (בלוגים)
 *
 *    דף מוצר 404: ודא שהמוצר פורסם לערוץ ה-Headless / חנות מותאמת אישית של האפליקציה:
 *    מוצר → Publishing → בחר את כל הערוצים הרלוונטיים (כולל Custom storefront אם קיים).
 * 4. התקן את האפליקציה והעתק את ה-Storefront access token
 * 5. הוסף ל-.env.local:
 *    NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN=your-store-name (ללא .myshopify.com)
 *    NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN=shpss_xxxxx (או shpat_xxxxx)
 *    (אופציונלי) NEXT_PUBLIC_SHOPIFY_COLLECTION_SS26_HANDLE=slug-של-הקולקציה-בשופיפיי
 *    ברירת המחדל: spring-summer-2026 — אם ה-handle בקישור /collections/... שונה, הגדר את המשתנה.
 * 
 * הערה: השתמש ב-"API secret key" מההגדרות (הערך שמתחיל ב-shpss_)
 *        לא צריך את ה-"API key" - רק את ה-secret key
 */

const domain = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || '';
const storefrontAccessToken = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN || '';

/** Collection handle (/collections/...) for Spring Summer 2026. Override in .env if Shopify uses another slug. */
export const SHOPIFY_COLLECTION_SS26_HANDLE =
  process.env.NEXT_PUBLIC_SHOPIFY_COLLECTION_SS26_HANDLE || 'spring-summer-2026';

/** Collection shown in the homepage "New Arrivals" section, in the order set for it in Shopify admin. */
export const SHOPIFY_COLLECTION_HOME_HANDLE =
  process.env.NEXT_PUBLIC_SHOPIFY_COLLECTION_HOME_HANDLE || 'winter-2026-2027';

// הוסף .myshopify.com אם לא קיים
const storeDomain = domain.includes('.myshopify.com')
  ? domain
  : `${domain}.myshopify.com`;

/** How long catalog/content Shopify responses may be cached (ISR). */
export const SHOPIFY_CATALOG_REVALIDATE_SECONDS = 60;

// Shopify credentials check - will fail gracefully if missing

/**
 * Creates a Shopify Storefront client with Buyer-IP header for server-side use
 * This helps Shopify understand requests come from different buyers, reducing rate limits
 */
export function createServerShopifyClient(buyerIp?: string | null) {
  const headers: Record<string, string> = {
    'X-Shopify-Storefront-Access-Token': storefrontAccessToken,
    'Content-Type': 'application/json',
  };
  
  if (buyerIp) {
    headers['Shopify-Storefront-Buyer-IP'] = buyerIp;
  }
  
  return new GraphQLClient(
    `https://${storeDomain}/api/2024-07/graphql.json`,
    {
      headers,
      fetch: (url, options) =>
        fetch(url, {
          ...options as RequestInit,
          // ISR-friendly: allows /blog and /sitemap.xml to be statically generated
          next: { revalidate: SHOPIFY_CATALOG_REVALIDATE_SECONDS },
        } as RequestInit),
    }
  );
}

/**
 * Extract buyer IP from request headers (for use in API routes)
 */
export function getBuyerIpFromHeaders(headers: Headers): string | null {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || null;
  }
  return headers.get('x-real-ip') || null;
}

/** Default client for product/blog/sitemap reads — cacheable for static generation. */
export const shopifyClient = new GraphQLClient(
  `https://${storeDomain}/api/2024-07/graphql.json`,
  {
    headers: {
      'X-Shopify-Storefront-Access-Token': storefrontAccessToken,
      'Content-Type': 'application/json',
    },
    fetch: (url, options) =>
      fetch(url, {
        ...options as RequestInit,
        next: { revalidate: SHOPIFY_CATALOG_REVALIDATE_SECONDS },
      } as RequestInit),
  }
);

/** Uncached client for cart mutations / fresh cart reads (never use on static pages). */
export const shopifyClientDynamic = new GraphQLClient(
  `https://${storeDomain}/api/2024-07/graphql.json`,
  {
    headers: {
      'X-Shopify-Storefront-Access-Token': storefrontAccessToken,
      'Content-Type': 'application/json',
    },
    fetch: (url, options) =>
      fetch(url, {
        ...options as RequestInit,
        cache: 'no-store',
      } as RequestInit),
  }
);

export const PRODUCTS_QUERY = `
  query getProducts($first: Int!, $query: String, $sortKey: ProductSortKeys, $reverse: Boolean) {
    products(first: $first, query: $query, sortKey: $sortKey, reverse: $reverse) {
      edges {
        node {
          id
          title
          handle
          description
          descriptionHtml
          productType
          vendor
          tags
          createdAt
          priceRange {
            minVariantPrice {
              amount
              currencyCode
            }
          }
          compareAtPriceRange {
            minVariantPrice {
              amount
              currencyCode
            }
          }
          images(first: 5) {
            edges {
              node {
                url
                altText
              }
            }
          }
          variants(first: 50) {
            edges {
              node {
                id
                title
                price {
                  amount
                  currencyCode
                }
                compareAtPrice {
                  amount
                  currencyCode
                }
                availableForSale
                quantityAvailable
                selectedOptions {
                  name
                  value
                }
              }
            }
          }
        }
      }
    }
  }
`;

/** Grid card fields — no descriptions, fewer images/variants */
const PRODUCT_LIST_FIELDS = `
  id
  title
  handle
  productType
  vendor
  tags
  createdAt
  priceRange {
    minVariantPrice {
      amount
      currencyCode
    }
  }
  compareAtPriceRange {
    minVariantPrice {
      amount
      currencyCode
    }
  }
  images(first: 4) {
    edges {
      node {
        url
        altText
      }
    }
  }
  variants(first: 12) {
    edges {
      node {
        id
        title
        price {
          amount
          currencyCode
        }
        compareAtPrice {
          amount
          currencyCode
        }
        availableForSale
        quantityAvailable
        selectedOptions {
          name
          value
        }
      }
    }
  }
`;

/** Lightweight catalog/grid query — no descriptions, fewer images/variants */
export const PRODUCTS_LIST_QUERY = `
  query getProductsList($first: Int!, $query: String, $sortKey: ProductSortKeys, $reverse: Boolean) {
    products(first: $first, query: $query, sortKey: $sortKey, reverse: $reverse) {
      edges {
        node {
          ${PRODUCT_LIST_FIELDS}
        }
      }
    }
  }
`;

/**
 * One collection's grid products, in its Shopify admin sort order.
 * The products search ignores `collection:` terms, so collections are read directly.
 */
export const COLLECTION_PRODUCTS_LIST_QUERY = `
  query getCollectionProductsList($handle: String!, $first: Int!) {
    collection(handle: $handle) {
      products(first: $first, sortKey: COLLECTION_DEFAULT) {
        edges {
          node {
            ${PRODUCT_LIST_FIELDS}
          }
        }
      }
    }
  }
`;

/**
 * Server-side Shopify search query per category tab. Sold-out products are
 * never listed. Only ss26 adds a category term (collection); bags/wallets/belts
 * rely on the proven client-side title/type filter since store data mixes Hebrew/English.
 */
export function getCategorySearchQuery(
  category: 'bags' | 'belts' | 'wallets' | 'all' | 'ss26' | 'sale'
): string {
  const inStock = 'available_for_sale:true';
  if (category === 'ss26') {
    return `collection:${SHOPIFY_COLLECTION_SS26_HANDLE} AND ${inStock}`;
  }
  return inStock;
}

export const PRODUCT_QUERY = `
  query getProduct($handle: String!) {
    product(handle: $handle) {
      id
      title
      handle
      description
      descriptionHtml
      productType
      vendor
      tags
      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
      }
      images(first: 10) {
        edges {
          node {
            url
            altText
          }
        }
      }
      variants(first: 10) {
        edges {
          node {
            id
            sku
            title
            price {
              amount
              currencyCode
            }
            availableForSale
            quantityAvailable
            selectedOptions {
              name
              value
            }
            image {
              url
              altText
            }
          }
        }
      }
    }
  }
`;

export const CREATE_CART_MUTATION = `
  mutation createCart($cartInput: CartInput!) {
    cartCreate(input: $cartInput) {
      cart {
        id
        checkoutUrl
        buyerIdentity {
          email
          phone
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const ADD_TO_CART_MUTATION = `
  mutation addToCart($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart {
        id
        checkoutUrl
        lines(first: 100) {
          edges {
            node {
              id
              quantity
              merchandise {
                ... on ProductVariant {
                  id
                  title
                  price {
                    amount
                    currencyCode
                  }
                  product {
                    title
                    vendor
                    images(first: 1) {
                      edges {
                        node {
                          url
                          altText
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
        cost {
          totalAmount {
            amount
            currencyCode
          }
        }
      }
    }
  }
`;

export const REMOVE_CART_LINES_MUTATION = `
  mutation removeCartLines($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart {
        id
        checkoutUrl
        lines(first: 100) {
          edges {
            node {
              id
              quantity
              merchandise {
                ... on ProductVariant {
                  id
                  title
                  price {
                    amount
                    currencyCode
                  }
                  product {
                    title
                    vendor
                    images(first: 1) {
                      edges {
                        node {
                          url
                          altText
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const UPDATE_CART_LINES_MUTATION = `
  mutation updateCartLines($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart {
        id
        checkoutUrl
        lines(first: 100) {
          edges {
            node {
              id
              quantity
              merchandise {
                ... on ProductVariant {
                  id
                  title
                  price {
                    amount
                    currencyCode
                  }
                  product {
                    title
                    vendor
                    images(first: 1) {
                      edges {
                        node {
                          url
                          altText
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

// New mutation for adding delivery addresses (replaces deprecated deliveryAddressPreferences)
export const CART_DELIVERY_ADDRESSES_ADD_MUTATION = `
  mutation cartDeliveryAddressesAdd($cartId: ID!, $addresses: [CartSelectableAddressInput!]!) {
    cartDeliveryAddressesAdd(cartId: $cartId, addresses: $addresses) {
      cart {
        id
        checkoutUrl
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

export const UPDATE_CART_BUYER_IDENTITY_MUTATION = `
  mutation cartBuyerIdentityUpdate($cartId: ID!, $buyerIdentity: CartBuyerIdentityInput!) {
    cartBuyerIdentityUpdate(cartId: $cartId, buyerIdentity: $buyerIdentity) {
      cart {
        id
        checkoutUrl
        buyerIdentity {
          email
          phone
          deliveryAddressPreferences {
            ... on MailingAddress {
              address1
              address2
              city
              zip
              country
              firstName
              lastName
              phone
            }
          }
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const UPDATE_CART_DISCOUNT_CODES_MUTATION = `
  mutation cartDiscountCodesUpdate($cartId: ID!, $discountCodes: [String!]) {
    cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
      cart {
        id
        checkoutUrl
        cost {
          totalAmount {
            amount
            currencyCode
          }
          subtotalAmount {
            amount
            currencyCode
          }
        }
        discountCodes {
          code
          applicable
        }
        discountAllocations {
          discountedAmount {
            amount
            currencyCode
          }
        }
      }
      userErrors {
        field
        message
      }
      warnings {
        code
        message
      }
    }
  }
`;

export const ARTICLES_QUERY = `
  query getArticles($first: Int!) {
    articles(first: $first, sortKey: PUBLISHED_AT, reverse: true) {
      edges {
        node {
          id
          title
          handle
          excerpt
          publishedAt
          image {
            url
            altText
          }
          blog {
            handle
          }
          authorV2 {
            name
          }
        }
      }
    }
  }
`;

export const ARTICLE_BY_HANDLE_QUERY = `
  query getArticleByHandle($handle: String!) {
    articles(first: 1, query: $handle) {
      edges {
        node {
          id
          title
          handle
          contentHtml
          excerpt
          publishedAt
          image {
            url
            altText
          }
          authorV2 {
            name
          }
          blog {
            handle
            title
          }
        }
      }
    }
  }
`;

export const GET_CART_QUERY = `
  query getCart($id: ID!) {
    cart(id: $id) {
      id
      checkoutUrl
      lines(first: 100) {
        edges {
          node {
            id
            quantity
            merchandise {
              ... on ProductVariant {
                id
                title
                availableForSale
                quantityAvailable
                selectedOptions {
                  name
                  value
                }
                price {
                  amount
                  currencyCode
                }
                product {
                  title
                  handle
                  vendor
                  images(first: 1) {
                    edges {
                      node {
                        url
                        altText
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
      buyerIdentity {
        email
        phone
      }
    }
  }
`;

