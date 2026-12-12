import { notFound } from 'next/navigation';
import BuyingGuidePage, { buyingGuideMetadata } from '@/components/seo/BuyingGuidePage';
import { BUYING_GUIDES, getBuyingGuide } from '@/lib/buying-guides';

export const dynamicParams = false;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return BUYING_GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const guide = getBuyingGuide((await params).slug);
  return guide ? buyingGuideMetadata(guide) : {};
}

export default async function GuidePage({ params }: PageProps) {
  const guide = getBuyingGuide((await params).slug);
  if (!guide) notFound();
  return <BuyingGuidePage guide={guide} />;
}
