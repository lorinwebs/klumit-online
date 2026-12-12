import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { shopifyClient, PRODUCT_QUERY, PRODUCTS_QUERY } from '@/lib/shopify';
import ProductClient from './ProductClient';
import JsonLd from '@/components/seo/JsonLd';
import ProductBrowseLinks from '@/components/seo/ProductBrowseLinks';
import { CATEGORY_PAGES, SUBCATEGORY_PAGES, type SubcategoryPage } from '@/lib/category-pages';
import { brandPageForVendor, brandPath } from '@/lib/brand-pages';
import { SITE_URL, generateProductJsonLd, generateBreadcrumbJsonLd } from '@/lib/seo';
import { productSeoOverride } from '@/lib/product-seo';
import { isProductSoldOut } from '@/lib/product-availability';
import { isDevOnlyProductHidden } from '@/lib/dev-only-products';
import { matchesCatalogCategory } from '@/lib/product-search';
import { matchesSubcategory } from '@/lib/products-server';
import { guideLinksForProduct } from '@/lib/buying-guides';

interface Product {
  id: string;
  title: string;
  handle: string;
  description: string;
  descriptionHtml?: string;
  productType?: string;
  vendor?: string;
  tags?: string[];
  priceRange: {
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
  variants: {
    edges: Array<{
      node: {
        id: string;
        sku?: string;
        title: string;
        price: {
          amount: string;
          currencyCode: string;
        };
        availableForSale: boolean;
        quantityAvailable: number;
        selectedOptions?: Array<{
          name: string;
          value: string;
        }>;
        image?: {
          url: string;
          altText: string | null;
        } | null;
      };
    }>;
  };
}

interface PageProps {
  params: Promise<{
    handle: string;
  }>;
}

const tagsWith = (product: Product, prefix: string) => (product.tags ?? []).filter((tag) => tag.startsWith(prefix));

/** Same kind of item first (category, then bag type), then the same brand and material; never the other gender's. */
function rankRelated(product: Product, candidates: Product[]): Product[] {
  const category = Object.values(CATEGORY_PAGES).find((page) => matchesCatalogCategory(product, page.category))?.category;
  const types = new Set(tagsWith(product, 'type:'));
  const materials = new Set(tagsWith(product, 'material:'));
  const gender = tagsWith(product, 'gender:')[0];
  const score = (p: Product) => {
    const otherGender = tagsWith(p, 'gender:')[0];
    return (
      (category && matchesCatalogCategory(p, category) ? 8 : 0) +
      tagsWith(p, 'type:').filter((tag) => types.has(tag)).length * 4 +
      (p.vendor && p.vendor === product.vendor ? 2 : 0) +
      tagsWith(p, 'material:').filter((tag) => materials.has(tag)).length -
      (gender && otherGender && gender !== otherGender ? 10 : 0)
    );
  };
  return candidates
    .map((p, index) => ({ p, index, score: score(p) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ p }) => p);
}

/** The bag-type page the product's own name points to ("תיק כתף…" → תיקי כתף), else the first that lists it */
function primarySubcategory(title: string, pages: SubcategoryPage[]) {
  const typed = pages.filter((page) => page.parent);
  return typed.find((page) => title.includes(page.name.replace(/^תיקי /, 'תיק '))) ?? typed[0];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { handle: rawHandle } = await params;
  const handle = decodeURIComponent(rawHandle);
  
  try {
    const productData = await shopifyClient.request<{ product: Product }>(
      PRODUCT_QUERY,
      { handle }
    );
    
    if (!productData.product || isDevOnlyProductHidden(productData.product)) {
      return {
        title: 'מוצר לא נמצא',
      };
    }
    
    const product = productData.product;
    const price = parseFloat(product.priceRange.minVariantPrice.amount).toFixed(0);
    const image = product.images.edges[0]?.node.url;
    const seo = productSeoOverride(handle);

    const description =
      seo?.description ||
      product.description?.slice(0, 160) ||
      `${product.title} - תיק יוקרתי מאיטליה. מחיר: ₪${price}. משלוח חינם מעל 500₪.`;
    const title = seo?.title || product.title;
    const ogTitle = seo?.title || `${product.title} | קלומית`;

    return {
      title: { absolute: title },
      description,
      alternates: {
        canonical: `https://www.klumit-online.co.il/products/${handle}`,
      },
      openGraph: {
        title: ogTitle,
        description,
        type: 'website',
        locale: 'he_IL',
        siteName: 'Klumit - קלומית',
        url: `https://www.klumit-online.co.il/products/${handle}`,
        images: image ? [{ url: image, width: 1200, height: 1200, alt: product.title }] : [],
      },
      twitter: {
        card: 'summary_large_image',
        title: ogTitle,
        description,
        images: image ? [image] : [],
      },
    };
  } catch {
    return {
      title: 'מוצר',
    };
  }
}

export default async function ProductPage({ params }: PageProps) {
  const { handle: rawHandle } = await params;
  const handle = decodeURIComponent(rawHandle);

  try {
    // Fetch product data on server
    const productData = await shopifyClient.request<{ product: Product }>(
      PRODUCT_QUERY,
      { handle }
    );

    if (!productData.product || isDevOnlyProductHidden(productData.product)) {
      notFound();
    }

    // Fetch related products (all other products)
    let relatedProducts: Product[] = [];
    try {
      const productsData = await shopifyClient.request<{
        products: { edges: Array<{ node: Product }> };
      }>(PRODUCTS_QUERY, {
        first: 50,
      });
      const allProducts = productsData.products.edges.map((edge) => edge.node);
      // Exclude current product and anything sold out
      relatedProducts = rankRelated(
        productData.product,
        allProducts.filter((p) => p.id !== productData.product.id && !isProductSoldOut(p))
      );
    } catch (error) {
      // Continue without related products
    }

    const product = productData.product;
    const firstVariant = product.variants.edges[0]?.node;
    const productJsonLd = generateProductJsonLd({
      title: product.title,
      description: product.description,
      handle: product.handle,
      images: product.images.edges.map((e) => ({ url: e.node.url, altText: e.node.altText || undefined })),
      brand: product.vendor || undefined,
      sku: firstVariant?.sku || undefined,
      price: product.priceRange.minVariantPrice.amount,
      currency: product.priceRange.minVariantPrice.currencyCode,
      available: product.variants.edges.some((edge) => edge.node.availableForSale),
      productType: product.productType || '',
      tags: product.tags || [],
    });

    const categoryPage = Object.values(CATEGORY_PAGES).find((page) =>
      matchesCatalogCategory(product, page.category)
    );
    const subcategories = SUBCATEGORY_PAGES.filter((page) => matchesSubcategory(product, page));
    const subcategory = primarySubcategory(product.title, subcategories);
    const brandPage = brandPageForVendor(product.vendor);
    const breadcrumbJsonLd = generateBreadcrumbJsonLd([
      { name: 'בית', url: SITE_URL },
      categoryPage
        ? { name: categoryPage.name, url: `${SITE_URL}${categoryPage.path}` }
        : { name: 'מוצרים', url: `${SITE_URL}/products` },
      ...(subcategory ? [{ name: subcategory.name, url: `${SITE_URL}${subcategory.path}` }] : []),
      { name: product.title, url: `${SITE_URL}/products/${handle}` },
    ]);
    const browseLinks = [
      ...guideLinksForProduct(product),
      ...subcategories.map((page) => ({ href: page.path, label: page.heading })),
      ...(categoryPage ? [{ href: categoryPage.path, label: categoryPage.heading }] : []),
      ...(brandPage ? [{ href: brandPath(brandPage), label: brandPage.heading ?? brandPage.name }] : []),
    ];

    return (
      <div className="min-h-screen flex flex-col bg-cream overflow-x-clip">
        <JsonLd data={productJsonLd} />
        <JsonLd data={breadcrumbJsonLd} />
        <Header />
        <ProductClient product={product} relatedProducts={relatedProducts} />
        <ProductBrowseLinks links={browseLinks} />
        <Footer />
      </div>
    );
  } catch (error) {
    notFound();
  }
}
