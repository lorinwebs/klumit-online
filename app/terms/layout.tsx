import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'תקנון האתר',
  description: 'תקנון האתר של קלומית: תנאי השימוש, הזמנות ותשלומים, מחירים, משלוחים ואחריות.',
  alternates: { canonical: 'https://www.klumit-online.co.il/terms' },
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
