import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import JsonLd from '@/components/seo/JsonLd';
import FaqList from '@/components/seo/FaqList';
import { GuideLinks } from '@/components/seo/SeoGuide';
import { BUYING_GUIDES, type BuyingGuide } from '@/lib/buying-guides';
import { SITE_URL, generateBreadcrumbJsonLd, generateFaqJsonLd, generateGuideJsonLd } from '@/lib/seo';

export function buyingGuideMetadata(guide: BuyingGuide): Metadata {
  const url = `${SITE_URL}${guide.path}`;
  return {
    title: { absolute: guide.title },
    description: guide.description,
    alternates: { canonical: url },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url,
      type: 'article',
      locale: 'he_IL',
      siteName: 'Klumit - קלומית',
      images: ['/og-image.png'],
    },
  };
}

export default function BuyingGuidePage({ guide }: { guide: BuyingGuide }) {
  const url = `${SITE_URL}${guide.path}`;
  const otherGuides = BUYING_GUIDES.filter((item) => item.path !== guide.path).map((item) => ({
    href: item.path,
    label: item.name,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <JsonLd
        data={generateGuideJsonLd({
          title: guide.heading,
          description: guide.description,
          url,
          datePublished: guide.datePublished,
        })}
      />
      <JsonLd data={generateFaqJsonLd(guide.faq)} />
      <JsonLd
        data={generateBreadcrumbJsonLd([
          { name: 'בית', url: SITE_URL },
          { name: 'המגזין', url: `${SITE_URL}/blog` },
          { name: guide.name, url },
        ])}
      />
      <Header />
      <main id="main-content" className="flex-grow">
        <header className="bg-cream-deep">
          <div className="mx-auto max-w-[800px] px-4 py-10 md:py-14">
            <nav aria-label="breadcrumb" className="mb-6">
              <ol className="flex flex-wrap items-center gap-2 text-xs font-light text-stone">
                <li>
                  <Link href="/" className="transition-colors hover:text-espresso">
                    בית
                  </Link>
                </li>
                <li aria-hidden>/</li>
                <li>
                  <Link href="/blog" className="transition-colors hover:text-espresso">
                    המגזין
                  </Link>
                </li>
                <li aria-hidden>/</li>
                <li className="text-stone-dark">{guide.name}</li>
              </ol>
            </nav>
            <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-stone">{guide.eyebrow}</p>
            <h1 className="text-balance font-display text-3xl font-light leading-snug text-espresso md:text-4xl">
              {guide.heading}
            </h1>
            <div className="mt-5 max-w-2xl space-y-3">
              {guide.intro.map((paragraph) => (
                <p key={paragraph} className="text-[15px] leading-relaxed text-stone-dark md:text-base">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </header>

        <article className="mx-auto max-w-[800px] px-4 py-10 md:py-14">
          {guide.comparison && guide.comparison.rows.length > 0 && (
            <section className="mb-10" aria-labelledby="guide-comparison">
              <h2 id="guide-comparison" className="mb-4 font-display text-2xl font-light text-espresso">
                {guide.comparison.heading}
              </h2>
              <ul className="divide-y divide-sand border-y border-sand md:hidden">
                {guide.comparison.rows.map((row) => (
                  <li key={row.href} className="py-4">
                    <Link
                      href={row.href}
                      className="text-[15px] text-espresso underline decoration-sand-dark underline-offset-4 transition-colors hover:decoration-espresso"
                    >
                      {row.model}
                    </Link>
                    <p className="mt-1 text-sm text-stone-dark">
                      {row.dimensions} · {row.price}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-stone">{row.features}</p>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-y border-sand text-right text-[15px] text-stone-dark">
                  <thead>
                    <tr className="border-b border-sand text-sm text-espresso">
                      <th className="py-3 pe-4 font-medium">דגם</th>
                      <th className="py-3 pe-4 font-medium">מידה</th>
                      <th className="py-3 pe-4 font-medium">מאפיינים</th>
                      <th className="py-3 font-medium">מחיר</th>
                    </tr>
                  </thead>
                  <tbody>
                    {guide.comparison.rows.map((row) => (
                      <tr key={row.href} className="border-b border-sand last:border-b-0">
                        <td className="py-3 pe-4 align-top">
                          <Link
                            href={row.href}
                            className="text-espresso underline decoration-sand-dark underline-offset-4 transition-colors hover:decoration-espresso"
                          >
                            {row.model}
                          </Link>
                        </td>
                        <td className="py-3 pe-4 align-top whitespace-nowrap">{row.dimensions}</td>
                        <td className="py-3 pe-4 align-top">{row.features}</td>
                        <td className="py-3 align-top whitespace-nowrap">{row.price}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {guide.sections.map((section) => (
            <section key={section.heading} className="mb-10">
              <h2 className="mb-3 font-display text-2xl font-light text-espresso">{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mb-3 text-[15px] leading-relaxed text-stone-dark last:mb-0 md:text-base">
                  {paragraph}
                </p>
              ))}
              {section.links && section.links.length > 0 && (
                <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                  {section.links.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="text-[15px] text-espresso underline decoration-sand-dark underline-offset-4 transition-colors hover:decoration-espresso"
                    >
                      {link.label}
                    </Link>
                  ))}
                </p>
              )}
            </section>
          ))}

          <section className="mb-12" aria-labelledby="guide-picks">
            <h2 id="guide-picks" className="mb-4 font-display text-2xl font-light text-espresso">
              מאיפה מתחילים
            </h2>
            <ul className="divide-y divide-sand border-y border-sand">
              {guide.picks.map((pick) => (
                <li key={pick.href}>
                  <Link href={pick.href} className="group flex flex-col gap-0.5 py-4 transition-colors hover:text-espresso">
                    <span className="text-[15px] text-espresso underline decoration-sand-dark underline-offset-4 group-hover:decoration-espresso">
                      {pick.label}
                    </span>
                    <span className="text-sm font-light text-stone">{pick.note}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <h2 className="mb-6 font-display text-2xl font-light text-espresso md:text-3xl">שאלות נפוצות</h2>
          <FaqList items={guide.faq} />

          <GuideLinks
            links={[
              ...otherGuides,
              { href: '/blog', label: 'המגזין' },
              { href: '/shipping', label: 'משלוחים' },
              { href: '/returns', label: 'החזרות והחלפות' },
            ]}
          />
        </article>
      </main>
      <Footer />
    </div>
  );
}
