import type { Metadata } from 'next';
import SubcategoryLandingPage, { subcategoryMetadata } from '@/components/seo/SubcategoryLandingPage';
import { getSubcategoryPage } from '@/lib/category-pages';

// Must be a numeric literal for Next.js segment config static analysis
export const revalidate = 60;

const page = getSubcategoryPage('men')!;

export function generateMetadata(): Promise<Metadata> {
  return subcategoryMetadata(page);
}

export default function MenPage() {
  return <SubcategoryLandingPage page={page} />;
}
