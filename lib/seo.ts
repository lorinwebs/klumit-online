import { detectProductMaterial, materialSchemaValue } from '@/lib/product-material';
import { STORE_POLICY } from '@/lib/store-policy';
import { discountedPrice, promotionForVendor } from '@/lib/site-promotion';

export const SITE_URL = 'https://www.klumit-online.co.il';

const ORGANIZATION = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'KLUMIT',
  logo: `${SITE_URL}/logo-klumit.svg`,
} as const;

export function productUrl(handle: string) {
  return `${SITE_URL}/products/${handle}`;
}

interface ProductSchemaInput {
  title: string;
  description: string;
  handle: string;
  images: Array<{ url: string; altText?: string }>;
  brand?: string;
  sku?: string;
  price: string;
  currency?: string;
  available: boolean;
  productType?: string;
  tags?: string[];
  variants?: Array<{ selectedOptions?: Array<{ name: string; value: string }> }>;
}

const COLOR_OPTION = /^(color|colour|צבע)$/i;

const COLOR_TO_HEBREW: Record<string, string> = {
  black: 'שחור',
  white: 'לבן',
  navy: 'כחול נייבי',
  blue: 'כחול',
  brown: 'חום',
  camel: 'קאמל',
  camal: 'קאמל',
  red: 'אדום',
  burgundy: 'בורדו',
  gray: 'אפור',
  grey: 'אפור',
  beige: 'בז',
  green: 'ירוק',
  cognac: 'קוניאק',
  taupe: 'טאופ',
  khaki: 'חאקי',
};

const TITLE_COLORS = [
  'כחול נייבי',
  'כחול כהה',
  'חום כהה',
  'אפור זית',
  'שחור',
  'לבן',
  'חום',
  'קאמל',
  'בורדו',
  'אדום',
  'ירוק',
  'אפור',
  'בז',
  'קוניאק',
  'כחול',
];

function hebrewColor(value: string): string {
  const trimmed = value.trim();
  return COLOR_TO_HEBREW[trimmed.toLowerCase()] ?? trimmed;
}

/** One known color from variant options, tags, or the product title/description. */
export function detectProductColor(product: {
  title: string;
  description?: string;
  tags?: string[];
  variants?: Array<{ selectedOptions?: Array<{ name: string; value: string }> }>;
}): string | undefined {
  const optionColors = new Set<string>();
  for (const variant of product.variants ?? []) {
    const option = variant.selectedOptions?.find((item) => COLOR_OPTION.test(item.name.trim()));
    if (option?.value && option.value !== 'Default Title') optionColors.add(hebrewColor(option.value));
  }
  if (optionColors.size === 1) return [...optionColors][0];
  if (optionColors.size > 1) return undefined;

  const tagged = (product.tags ?? [])
    .map((tag) => tag.trim())
    .find((tag) => /^color:/i.test(tag));
  if (tagged) return hebrewColor(tagged.slice(tagged.indexOf(':') + 1));

  const text = `${product.title}\n${product.description ?? ''}`;
  const labeled = text.match(/צבע\s*:?\s*([^\n,.;]+)/);
  if (labeled?.[1]) return hebrewColor(labeled[1]);
  return TITLE_COLORS.find((color) => text.includes(color));
}

function detectSuggestedGender(product: { title: string; tags?: string[] }): 'Male' | 'Female' | undefined {
  const tags = product.tags ?? [];
  const men = tags.includes('gender:men') || /לגבר|לגברים/.test(product.title);
  const women = tags.includes('gender:women') || /לאישה|לנשים/.test(product.title);
  if (men && !women) return 'Male';
  if (women && !men) return 'Female';
  return undefined;
}

export function generateProductJsonLd(product: ProductSchemaInput) {
  const category = detectCategory(product.productType || '', product.title);
  const material = detectProductMaterial(
    product.title,
    product.description,
    product.productType,
    ...(product.tags || [])
  );
  const materialValue = materialSchemaValue(material);
  const color = detectProductColor(product);
  const suggestedGender = detectSuggestedGender(product);
  // The page shows the scheduled sale price, so the offer carries the same number
  const promotion = promotionForVendor(product.brand);
  const price = promotion ? discountedPrice(parseFloat(product.price), promotion.percent) : parseFloat(product.price);
  const shippingRate =
    price >= STORE_POLICY.freeShippingThreshold ? 0 : STORE_POLICY.standardShippingPrice;
  const { min: minDeliveryDays, max: maxDeliveryDays } = STORE_POLICY.deliveryBusinessDays;

  // Price valid until end of next year — keeps Offer eligible for rich results.
  const priceValidUntil = promotion
    ? promotion.endsAt
    : `${new Date().getFullYear() + 1}-12-31T23:59:59+02:00`;
  // Start of the current price window (sale start, or Jan 1 of this year as a stable fallback)
  const validFrom = promotion
    ? promotion.startsAt
    : `${new Date().getFullYear()}-01-01T00:00:00+02:00`;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description || `${product.title} - תיק יוקרתי מאיטליה מקלומית`,
    url: productUrl(product.handle),
    image: product.images.map((img) => img.url),
    brand: {
      '@type': 'Brand',
      name: product.brand || 'Klumit',
    },
    ...(product.sku && { sku: product.sku }),
    ...(materialValue && { material: materialValue }),
    ...(color && { color }),
    ...(suggestedGender && {
      audience: {
        '@type': 'PeopleAudience',
        suggestedGender,
      },
    }),
    category: [
      category.label,
      {
        '@type': 'CategoryCode',
        inCodeSet: 'https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt',
        codeValue: category.gpc,
      },
    ],
    offers: {
      '@type': 'Offer',
      url: productUrl(product.handle),
      priceCurrency: product.currency || 'ILS',
      price: price.toFixed(2),
      validFrom,
      priceValidUntil,
      availability: product.available
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: ORGANIZATION,
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: shippingRate,
          currency: 'ILS',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'IL',
        },
        // Shipped the day the order is confirmed, so transit alone is the window promised on /shipping
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 0,
            maxValue: 0,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: minDeliveryDays,
            maxValue: maxDeliveryDays,
            unitCode: 'DAY',
          },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'IL',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: STORE_POLICY.returnWindowDays,
        returnMethod: ['https://schema.org/ReturnByMail', 'https://schema.org/ReturnInStore'],
        returnFees: 'https://schema.org/ReturnShippingFees',
        returnShippingFeesAmount: {
          '@type': 'MonetaryAmount',
          value: STORE_POLICY.returnCourierFee,
          currency: 'ILS',
        },
      },
    },
  };
}

export function generateBreadcrumbJsonLd(
  items: Array<{ name: string; url: string }>
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export interface FaqItem {
  question: string;
  answer: string;
}

/** Buying-guide article. The visible page must show the same headline and description. */
export function generateGuideJsonLd(guide: {
  title: string;
  description: string;
  url: string;
  datePublished: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    datePublished: guide.datePublished,
    dateModified: guide.datePublished,
    author: ORGANIZATION,
    publisher: ORGANIZATION,
    mainEntityOfPage: guide.url,
    url: guide.url,
    inLanguage: 'he-IL',
  };
}

/** Only for pages that show the same questions and answers as visible text. */
export function generateFaqJsonLd(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'he-IL',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function generateCollectionJsonLd(collection: {
  name: string;
  description: string;
  url: string;
  products: Array<{ title: string; handle: string }>;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: collection.name,
    description: collection.description,
    url: collection.url,
    inLanguage: 'he-IL',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: collection.products.length,
      itemListElement: collection.products.map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: productUrl(product.handle),
        name: product.title,
      })),
    },
  };
}

export function generateArticleJsonLd(article: {
  title: string;
  url: string;
  excerpt?: string | null;
  imageUrl?: string | null;
  publishedAt: string;
  authorName?: string | null;
  tags?: string[];
}) {
  // Articles signed by the store itself are written by the organization, not a person
  const byStore = !article.authorName || /קלומית|klumit/i.test(article.authorName);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    ...(article.excerpt && { description: article.excerpt }),
    ...(article.imageUrl && { image: [article.imageUrl] }),
    datePublished: article.publishedAt,
    author: byStore ? ORGANIZATION : { '@type': 'Person', name: article.authorName },
    publisher: ORGANIZATION,
    ...(article.tags?.length && { keywords: article.tags.join(', ') }),
    isPartOf: { '@id': BLOG_ID },
    mainEntityOfPage: article.url,
    url: article.url,
    inLanguage: 'he-IL',
  };
}

const BLOG_ID = `${SITE_URL}/blog#blog`;

export function generateBlogJsonLd(articles: Array<{ title: string; handle: string; publishedAt: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': BLOG_ID,
    name: 'המגזין של קלומית',
    description: 'מדריכים על תיקי עור, ארנקים וחגורות: איך בוחרים, איך מזהים עור אמיתי ואיך שומרים עליו.',
    url: `${SITE_URL}/blog`,
    inLanguage: 'he-IL',
    publisher: ORGANIZATION,
    blogPost: articles.map((article) => ({
      '@type': 'BlogPosting',
      headline: article.title,
      url: `${SITE_URL}/blog/${article.handle}`,
      datePublished: article.publishedAt,
    })),
  };
}

/** Custom Hebrew label + Google Product Category path for merchant listings. */
function detectCategory(
  productType: string,
  title: string
): { label: string; gpc: string } {
  const type = productType.toLowerCase();
  const t = title.toLowerCase();

  if (type.includes('wallet') || type.includes('ארנק') || t.includes('wallet') || t.includes('ארנק') || t.includes('מחזיק כרטיס')) {
    return {
      label: 'ארנקים',
      gpc: 'Apparel & Accessories > Handbags, Wallets & Cases > Wallets & Money Clips',
    };
  }
  if (type.includes('belt') || type.includes('חגור') || t.includes('belt') || t.includes('חגור')) {
    return {
      label: 'חגורות',
      gpc: 'Apparel & Accessories > Clothing Accessories > Belts',
    };
  }
  if (type.includes('bag') || type.includes('תיק') || t.includes('bag') || t.includes('תיק')) {
    return {
      label: 'תיקים',
      gpc: 'Apparel & Accessories > Handbags, Wallets & Cases > Handbags',
    };
  }
  return {
    label: 'אביזרי אופנה',
    gpc: 'Apparel & Accessories > Handbags, Wallets & Cases',
  };
}
