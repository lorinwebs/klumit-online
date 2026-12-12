import { MetadataRoute } from 'next';
import { BUYING_GUIDES } from '@/lib/buying-guides';
import { BRAND_PAGES, brandPath } from '@/lib/brand-pages';
import { CATEGORY_PAGES, MIN_SUBCATEGORY_PRODUCTS, SUBCATEGORY_PAGES } from '@/lib/category-pages';
import { SITE_URL } from '@/lib/seo';
import { shopifyClient } from '@/lib/shopify';
import { fetchCatalogProducts, filterSubcategoryProducts } from '@/lib/products-server';
import { coverAbsoluteUrl, getArticleCover } from '@/lib/blog-covers';

export const revalidate = 60;

const BASE_URL = SITE_URL;

const SITEMAP_PRODUCTS_PAGE = `
  query getSitemapProducts($first: Int!, $after: String) {
    products(first: $first, after: $after, sortKey: UPDATED_AT, reverse: true) {
      pageInfo { hasNextPage endCursor }
      edges {
        node {
          handle
          updatedAt
          images(first: 5) { edges { node { url } } }
        }
      }
    }
  }
`;

const SITEMAP_ARTICLES_QUERY = `
  query getSitemapArticles($first: Int!) {
    articles(first: $first, sortKey: PUBLISHED_AT, reverse: true) {
      edges {
        node {
          id
          title
          handle
          publishedAt
          image { url altText }
        }
      }
    }
  }
`;

type SitemapProduct = { handle: string; updatedAt: string; images: { edges: Array<{ node: { url: string } }> } };

async function fetchAllProductHandles(): Promise<SitemapProduct[]> {
  const all: SitemapProduct[] = [];
  let after: string | null = null;
  let hasNext = true;

  while (hasNext) {
    const cursor: string | null = after;
    const data: {
      products: {
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        edges: Array<{ node: SitemapProduct }>;
      };
    } = await shopifyClient.request(SITEMAP_PRODUCTS_PAGE, {
      first: 100,
      after: cursor,
    });

    for (const edge of data.products.edges) {
      all.push(edge.node);
    }
    hasNext = data.products.pageInfo.hasNextPage;
    after = data.products.pageInfo.endCursor;
    if (all.length > 2000) break;
  }
  return all;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const inStock = await fetchCatalogProducts('all');
  const subcategoryPages = SUBCATEGORY_PAGES.filter(
    (page) => filterSubcategoryProducts(inStock, page).length >= MIN_SUBCATEGORY_PRODUCTS
  );

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${BASE_URL}/products`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    ...Object.values(CATEGORY_PAGES).map((page) => ({
      url: `${BASE_URL}${page.path}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.9,
    })),
    ...subcategoryPages.map((page) => ({
      url: `${BASE_URL}${page.path}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.85,
    })),
    ...BRAND_PAGES.map((brand) => ({
      url: `${BASE_URL}${brandPath(brand)}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...BUYING_GUIDES.map((guide) => ({
      url: `${BASE_URL}${guide.path}`,
      lastModified: new Date(guide.datePublished),
      changeFrequency: 'monthly' as const,
      priority: 0.75,
    })),
    // Filtered /products?tab=… URLs are intentionally omitted — they canonicalize to /products.
    {
      url: `${BASE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/faq`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/shipping`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/returns`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
  ];

  let productPages: MetadataRoute.Sitemap = [];
  try {
    const products = await fetchAllProductHandles();
    productPages = products.map((node) => ({
      url: `${BASE_URL}/products/${node.handle}`,
      lastModified: new Date(node.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
      images: node.images.edges.map((edge) => edge.node.url),
    }));
  } catch (error) {
    console.error('Failed to fetch products for sitemap:', error);
  }

  let blogPages: MetadataRoute.Sitemap = [];
  try {
    const data = await shopifyClient.request<{
      articles: {
        edges: Array<{
          node: { id: string; title: string; handle: string; publishedAt: string; image: { url: string; altText: string | null } | null };
        }>;
      };
    }>(SITEMAP_ARTICLES_QUERY, { first: 100 });

    blogPages = [
      {
        url: `${BASE_URL}/blog`,
        lastModified: new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      },
      ...data.articles.edges.map(({ node }) => {
        const cover = getArticleCover(node);
        return {
          url: `${BASE_URL}/blog/${node.handle}`,
          lastModified: new Date(node.publishedAt),
          changeFrequency: 'monthly' as const,
          priority: 0.6,
          ...(cover && { images: [coverAbsoluteUrl(cover)] }),
        };
      }),
    ];
  } catch (error) {
    console.error('Failed to fetch articles for sitemap:', error);
  }

  return [...staticPages, ...productPages, ...blogPages];
}
