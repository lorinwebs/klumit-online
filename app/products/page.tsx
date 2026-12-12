import Header from '@/components/Header';
import Footer from '@/components/Footer';
import MytheresaGrid from '@/components/MytheresaGrid';
import { fetchCatalogProducts } from '@/lib/products-server';
import type { CatalogCategory } from '@/lib/product-search';
import type { Metadata } from 'next';

const VALID_TABS = ['all', 'bags', 'belts', 'wallets', 'ss26', 'sale'] as const;
type TabType = (typeof VALID_TABS)[number];

const TAB_META: Record<
  TabType,
  { title: string; description: string; canonical: string }
> = {
  all: {
    title: 'תיקים וארנקי עור איטלקיים | קלומית',
    description:
      'קטלוג תיקים, ארנקי עור וחגורות מאיטליה — Renato Angi, Mario Valentino ועוד. משלוח מהיום למחר, חינם מעל ₪500.',
    canonical: 'https://www.klumit-online.co.il/products',
  },
  // Filtered views stay on /products?tab=… but always canonicalize to /products
  bags: {
    title: 'תיקים מעור איטלקי לנשים ולגברים | קלומית',
    description: 'תיקים יוקרתיים מאיטליה — רוב הדגמים של Renato Angi מעור איטלקי אמיתי, ומותגים נוספים.',
    canonical: 'https://www.klumit-online.co.il/products',
  },
  belts: {
    title: 'חגורות איטלקיות לנשים | קלומית',
    description: 'חגורות איטלקיות מקלומית — עיצוב קלאסי ואיכות פרימיום.',
    canonical: 'https://www.klumit-online.co.il/products',
  },
  wallets: {
    title: 'ארנקי עור איטלקיים לנשים ולגברים | קלומית',
    description: 'ארנקי עור ומחזיקי כרטיסים מאיטליה — קלומית.',
    canonical: 'https://www.klumit-online.co.il/products',
  },
  ss26: {
    title: 'סתיו-חורף 26/27 | קלומית',
    description: 'קולקציית הסתיו-חורף 26/27 — עיצובים חדשים מאיטליה.',
    canonical: 'https://www.klumit-online.co.il/products',
  },
  sale: {
    title: 'סייל על תיקים וארנקים | קלומית',
    description: 'מבצעים והנחות על תיקים וארנקי עור איטלקיים בקלומית.',
    canonical: 'https://www.klumit-online.co.il/products',
  },
};

interface PageProps {
  searchParams: Promise<{ tab?: string; category?: string; vendor?: string; q?: string }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const raw = (params.category || params.tab || 'all').toLowerCase();
  const tab: TabType = VALID_TABS.includes(raw as TabType) ? (raw as TabType) : 'all';
  const meta = TAB_META[tab];
  const q = params.q?.trim();
  return {
    title: { absolute: q ? `חיפוש: ${q} | קלומית - Klumit` : meta.title },
    description: meta.description,
    alternates: { canonical: meta.canonical },
  };
}

export default async function ProductsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const raw = (params.category || params.tab || 'all').toLowerCase();
  const activeTab: TabType = VALID_TABS.includes(raw as TabType) ? (raw as TabType) : 'all';
  const vendor = params.vendor?.toLowerCase() || undefined;
  const query = params.q?.trim() || undefined;

  const initialProducts = await fetchCatalogProducts(activeTab as CatalogCategory);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main id="main-content" className="flex-grow" role="main">
        <MytheresaGrid
          category={activeTab}
          showViewAll={false}
          initialVendor={vendor}
          searchQuery={query}
          initialProducts={initialProducts}
        />
      </main>
      <Footer />
    </div>
  );
}
