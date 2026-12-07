import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SubcategoryLandingPage, { subcategoryMetadata } from '@/components/seo/SubcategoryLandingPage';
import { getSubcategoryPage, subcategoriesOf } from '@/lib/category-pages';

// Must be a numeric literal for Next.js segment config static analysis
export const revalidate = 60;
export const dynamicParams = false;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return subcategoriesOf('bags').map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const page = getSubcategoryPage((await params).slug);
  return page ? subcategoryMetadata(page) : {};
}

export default async function BagTypePage({ params }: PageProps) {
  const page = getSubcategoryPage((await params).slug);
  if (!page || page.parent !== 'bags') notFound();
  return <SubcategoryLandingPage page={page} />;
}
