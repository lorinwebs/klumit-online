import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'אודות קלומית | תיקים וארנקי עור איטלקיים מאז 1983' },
  description:
    'קלומית מייבאת תיקים וארנקי עור איטלקיים מאז 1983 — Renato Angi Venezia, Mario Valentino ועוד. חנות בתל אביב, גאולה 45, ומשלוח עד הבית.',
  alternates: {
    canonical: 'https://www.klumit-online.co.il/about',
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
