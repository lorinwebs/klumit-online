import type { Metadata } from 'next';

/** Base metadata; page-level generateMetadata overrides per tab. */
export const metadata: Metadata = {
  // A plain string here would drop the root template, leaving product titles without the brand
  title: {
    default: 'תיקים וארנקי עור איטלקיים | קלומית',
    template: '%s | קלומית',
  },
  description:
    'תיקים וארנקי עור איטלקיים מ-Renato Angi, Mario Valentino ועוד. משלוח מהיום למחר, חינם מעל ₪500.',
};

export default function ProductsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
