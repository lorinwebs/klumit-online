'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/LanguageContext';

/** Links from a product to the Hebrew landing pages it is listed on, so shown only on the Hebrew site */
export default function ProductBrowseLinks({ links }: { links: Array<{ href: string; label: string }> }) {
  const { language } = useLanguage();
  if (language !== 'he' || links.length === 0) return null;
  return (
    <nav aria-label="עוד בקלומית" className="mx-auto w-full max-w-[1400px] px-4 pb-12 md:px-8 md:pb-16">
      <h2 className="mb-4 font-display text-lg font-light text-espresso md:text-xl">עוד בקלומית</h2>
      <ul className="flex flex-wrap gap-2">
        {links.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="block border border-sand-dark bg-white px-3.5 py-1.5 text-[13px] text-stone-dark transition-colors duration-300 hover:border-espresso hover:text-espresso"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
