import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'הצהרת נגישות',
  description: 'הצהרת הנגישות של אתר קלומית: התאמות הנגישות באתר ופרטי הקשר לפניות בנושא נגישות.',
  alternates: { canonical: 'https://www.klumit-online.co.il/accessibility' },
};

export default function AccessibilityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
