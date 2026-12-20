import FaqList from '@/components/seo/FaqList';
import type { FaqItem } from '@/lib/seo';

/** Hebrew FAQ under a product; the same questions must appear in the page's FAQPage JSON-LD. */
export default function ProductFaq({ items }: { items: FaqItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="border-t border-sand bg-cream" aria-labelledby="product-faq">
      <div className="mx-auto max-w-3xl px-5 py-12 md:px-8 md:py-16">
        <h2 id="product-faq" className="mb-6 font-display text-2xl font-light text-espresso md:text-3xl">
          שאלות נפוצות
        </h2>
        <FaqList items={items} />
      </div>
    </section>
  );
}
