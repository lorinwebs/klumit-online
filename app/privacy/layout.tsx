import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'מדיניות פרטיות',
  description: 'מדיניות הפרטיות של קלומית: איזה מידע נאסף באתר, למה הוא משמש ואיך פונים אלינו בנושא.',
  alternates: { canonical: 'https://www.klumit-online.co.il/privacy' },
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
