import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductGridCard from '@/components/catalog/ProductGridCard';
import JsonLd from '@/components/seo/JsonLd';
import SeoGuide, { siteGuideLinks } from '@/components/seo/SeoGuide';
import {
  CATEGORY_PAGES,
  MIN_SUBCATEGORY_PRODUCTS,
  SUBCATEGORY_PAGES,
  type SubcategoryPage,
} from '@/lib/category-pages';
import { fetchSubcategoryProducts } from '@/lib/products-server';
import {
  SITE_URL,
  generateBreadcrumbJsonLd,
  generateCollectionJsonLd,
  generateFaqJsonLd,
} from '@/lib/seo';

function breadcrumbs(page: SubcategoryPage) {
  const parent = page.parent ? CATEGORY_PAGES[page.parent] : null;
  return [
    { name: 'בית', url: SITE_URL, href: '/' },
    ...(parent ? [{ name: parent.name, url: `${SITE_URL}${parent.path}`, href: parent.path }] : []),
    { name: page.name, url: `${SITE_URL}${page.path}`, href: page.path },
  ];
}

export async function subcategoryMetadata(page: SubcategoryPage): Promise<Metadata> {
  const url = `${SITE_URL}${page.path}`;
  const products = await fetchSubcategoryProducts(page);
  const image = products[0]?.images.edges[0]?.node.url;
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url },
    ...(products.length < MIN_SUBCATEGORY_PRODUCTS && { robots: { index: false, follow: true } }),
    openGraph: {
      title: `${page.title} | קלומית`,
      description: page.description,
      url,
      type: 'website',
      locale: 'he_IL',
      siteName: 'Klumit - קלומית',
      images: [image || '/og-image.png'],
    },
  };
}

/** Links to the sub-category pages, so each one is reachable from its siblings and from /bags */
export function SubcategoryLinks({
  pages = SUBCATEGORY_PAGES,
  currentPath,
  className = '',
}: {
  pages?: SubcategoryPage[];
  currentPath?: string;
  className?: string;
}) {
  const links = pages.filter((page) => page.path !== currentPath);
  if (links.length === 0) return null;
  return (
    <nav aria-label="לפי סוג" className={`mt-5 flex flex-wrap gap-2 ${className}`}>
      {links.map((page) => (
        <Link
          key={page.path}
          href={page.path}
          className="border border-sand-dark bg-white px-3.5 py-1.5 text-[13px] text-stone-dark transition-colors duration-300 hover:border-espresso hover:text-espresso"
        >
          {page.name}
        </Link>
      ))}
    </nav>
  );
}

export default async function SubcategoryLandingPage({ page }: { page: SubcategoryPage }) {
  const url = `${SITE_URL}${page.path}`;
  const products = await fetchSubcategoryProducts(page);
  const crumbs = breadcrumbs(page);

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <JsonLd
        data={generateCollectionJsonLd({ name: page.heading, description: page.description, url, products })}
      />
      <JsonLd data={generateBreadcrumbJsonLd(crumbs.map(({ name, url: itemUrl }) => ({ name, url: itemUrl })))} />
      <JsonLd data={generateFaqJsonLd(page.faq)} />
      <Header />
      <main id="main-content" className="flex-grow" role="main">
        <div className="mx-auto max-w-7xl px-4 pt-8 md:px-6 md:pt-10">
          <nav aria-label="breadcrumb" className="mb-6">
            <ol className="flex items-center gap-2 text-xs text-stone">
              {crumbs.map((crumb, index) =>
                index === crumbs.length - 1 ? (
                  <li key={crumb.href} className="text-stone-dark">
                    {crumb.name}
                  </li>
                ) : (
                  <li key={crumb.href} className="flex items-center gap-2">
                    <Link href={crumb.href} className="transition-colors hover:text-espresso">
                      {crumb.name}
                    </Link>
                    <span aria-hidden>/</span>
                  </li>
                )
              )}
            </ol>
          </nav>
          <h1 className="font-display text-3xl font-light text-espresso md:text-4xl">{page.heading}</h1>
          <div className="mt-4 max-w-2xl space-y-3">
            {page.intro.map((paragraph) => (
              <p key={paragraph} className="text-[15px] leading-relaxed text-stone-dark">
                {paragraph}
              </p>
            ))}
          </div>
          {page.featuredLinks && page.featuredLinks.length > 0 && (
            <nav aria-label="קישורים מומלצים" className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              {page.featuredLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-[14px] text-stone-dark underline underline-offset-4 decoration-sand-dark transition-colors duration-300 hover:text-espresso"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
          <p className="mt-4 text-[11px] uppercase tracking-[0.14em] text-black/40">{products.length} מוצרים</p>
          <SubcategoryLinks currentPath={page.path} />
        </div>

        <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
          <div className="grid grid-cols-2 gap-x-2 gap-y-8 md:grid-cols-3 md:gap-x-3 md:gap-y-10 lg:grid-cols-4 lg:gap-x-4">
            {products.map((product, index) => (
              <ProductGridCard key={product.id} product={product} priority={index < 4} />
            ))}
          </div>
        </div>

        <SeoGuide faq={page.faq} links={siteGuideLinks(page.path)} />
      </main>
      <Footer />
    </div>
  );
}
