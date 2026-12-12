/**
 * Shopify Admin GraphQL for personal WhatsApp coupons (API 2026-10).
 *
 * Uses the same SHOPIFY_ADMIN_API_TOKEN and NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN
 * the Next.js app already uses. The bridge needs both on Railway, and the
 * token needs read_discounts (automatic discounts) and write_discounts.
 */

import { resolveCouponPercentage } from './coupon-flow.mjs';

export const SHOPIFY_ADMIN_API_VERSION = '2026-10';

export const ACTIVE_AUTOMATIC_DISCOUNTS_QUERY = `
  query ActiveAutomaticDiscounts {
    discountNodes(first: 25, query: "method:automatic status:active") {
      nodes {
        discount {
          __typename
          ... on DiscountAutomaticBasic {
            title
            status
            combinesWith {
              orderDiscounts
              productDiscounts
              shippingDiscounts
            }
            customerGets {
              value {
                ... on DiscountPercentage {
                  percentage
                }
              }
              items {
                ... on AllDiscountItems {
                  allItems
                }
              }
            }
          }
        }
      }
    }
  }
`;

export const CODE_DISCOUNT_BY_CODE_QUERY = `
  query CodeDiscountNode($code: String!) {
    codeDiscountNodeByCode(code: $code) {
      id
      codeDiscount {
        ... on DiscountCodeBasic {
          status
          startsAt
          endsAt
          usageLimit
          asyncUsageCount
          customerGets {
            value {
              ... on DiscountPercentage {
                percentage
              }
            }
          }
        }
      }
    }
  }
`;

export const DISCOUNT_CODE_BASIC_CREATE = `
  mutation CreatePersonalCoupon($basicCodeDiscount: DiscountCodeBasicInput!) {
    discountCodeBasicCreate(basicCodeDiscount: $basicCodeDiscount) {
      codeDiscountNode {
        id
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

export function shopifyAdminConfig(env = process.env) {
  const token = env.SHOPIFY_ADMIN_API_TOKEN?.trim();
  const domain = (env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || env.SHOPIFY_STORE_DOMAIN || '').trim();
  if (!token || !domain) return null;
  const host = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const storeDomain = host.includes('.myshopify.com') ? host : `${host}.myshopify.com`;
  const version = (env.SHOPIFY_ADMIN_API_VERSION || SHOPIFY_ADMIN_API_VERSION).trim();
  return {
    token,
    url: `https://${storeDomain}/admin/api/${version}/graphql.json`,
  };
}

/** Map automatic-discount nodes into the shape resolveCouponPercentage expects. */
export function parseAutomaticDiscounts(data) {
  const connection = data?.discountNodes || data?.automaticDiscountNodes;
  const nodes = connection?.nodes || connection?.edges?.map((edge) => edge.node) || [];
  const discounts = [];
  for (const node of nodes) {
    const discount = node?.discount || node?.automaticDiscount;
    if (!discount || (discount.__typename && discount.__typename !== 'DiscountAutomaticBasic')) continue;
    const percentage = discount.customerGets?.value?.percentage;
    if (typeof percentage !== 'number' || !(percentage > 0)) continue;
    const combines = discount.combinesWith || {};
    discounts.push({
      title: discount.title || '',
      active: !discount.status || discount.status === 'ACTIVE',
      siteWide: discount.customerGets?.items?.allItems === true,
      percentage,
      combinesWithCode: Boolean(combines.orderDiscounts || combines.productDiscounts),
    });
  }
  return discounts;
}

export function isCodeCollision(userErrors) {
  return (userErrors || []).some((error) => {
    const code = String(error?.code || '');
    const message = String(error?.message || '');
    return code === 'DUPLICATE' || /already exists|already been taken|must be unique|\btaken\b/i.test(message);
  });
}

export function parseCodeNode(data) {
  const node = data?.codeDiscountNodeByCode;
  const discount = node?.codeDiscount;
  if (!node || !discount) return null;
  return {
    id: node.id,
    status: discount.status || null,
    startsAt: discount.startsAt || null,
    endsAt: discount.endsAt || null,
    usageLimit: discount.usageLimit ?? 1,
    usageCount: discount.asyncUsageCount ?? null,
    percentage: discount.customerGets?.value?.percentage ?? null,
  };
}

async function adminGraphql(config, query, variables, fetchImpl) {
  const response = await fetchImpl(config.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': config.token,
    },
    body: JSON.stringify({ query, variables }),
  });
  const body = await response.json();
  if (!response.ok || body?.errors?.length) {
    const message = body?.errors?.map((error) => error.message).join('; ') || `shopify_http_${response.status}`;
    throw new Error(message);
  }
  return body.data;
}

export function createShopifyDiscountClient(env = process.env, fetchImpl = globalThis.fetch) {
  const configured = () => shopifyAdminConfig(env);
  return {
    get isConfigured() {
      return Boolean(configured());
    },
    async listAutomatic() {
      const config = configured();
      if (!config) throw new Error('shopify_not_configured');
      const data = await adminGraphql(config, ACTIVE_AUTOMATIC_DISCOUNTS_QUERY, {}, fetchImpl);
      return parseAutomaticDiscounts(data);
    },
    async findCode(code) {
      const config = configured();
      if (!config) throw new Error('shopify_not_configured');
      const data = await adminGraphql(config, CODE_DISCOUNT_BY_CODE_QUERY, { code }, fetchImpl);
      return parseCodeNode(data);
    },
    async createCode(basicCodeDiscount) {
      const config = configured();
      if (!config) throw new Error('shopify_not_configured');
      const plan = resolveCouponPercentage([]);
      if (basicCodeDiscount?.customerGets?.value?.percentage > plan.percentage) {
        throw new Error('refusing coupon above the 30% cap');
      }
      const data = await adminGraphql(
        config,
        DISCOUNT_CODE_BASIC_CREATE,
        { basicCodeDiscount },
        fetchImpl
      );
      const payload = data?.discountCodeBasicCreate;
      const userErrors = payload?.userErrors || [];
      if (userErrors.length) {
        return {
          ok: false,
          collision: isCodeCollision(userErrors),
          message: userErrors.map((error) => error.message).join('; '),
        };
      }
      return { ok: true, id: payload?.codeDiscountNode?.id || null };
    },
  };
}
