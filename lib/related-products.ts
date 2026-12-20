import { CATEGORY_PAGES } from '@/lib/category-pages';
import { isMensLeatherWalletHandle } from '@/lib/product-seo';
import { matchesCatalogCategory } from '@/lib/product-search';

export interface RelatedProductInput {
  id?: string;
  title: string;
  handle: string;
  vendor?: string | null;
  productType?: string | null;
  tags?: string[] | null;
}

const tagsWith = (product: RelatedProductInput, prefix: string) =>
  (product.tags ?? []).filter((tag) => tag.startsWith(prefix));

function isMensLeatherWallet(product: RelatedProductInput): boolean {
  if (isMensLeatherWalletHandle(product.handle)) return true;
  const tags = product.tags ?? [];
  const mens =
    tags.includes('gender:men') || /לגבר|לגברים|גבר/.test(product.title);
  const leather = tags.includes('material:leather') || /עור/.test(product.title);
  const cardHolder = /מחזיק כרטיס|cardholder|card holder/i.test(product.title);
  return mens && leather && !cardHolder && matchesCatalogCategory(product, 'wallets');
}

function isMensCrossbody(product: RelatedProductInput): boolean {
  const tags = product.tags ?? [];
  const mens = tags.includes('gender:men') || /לגבר|לגברים/.test(product.title);
  const crossbody =
    tags.includes('type:crossbody') || /תיק צד|קרוסבודי|סלינג|מסנג|crossbody|sling|messenger/i.test(product.title);
  return mens && crossbody && matchesCatalogCategory(product, 'bags');
}

function baseScore(product: RelatedProductInput, candidate: RelatedProductInput): number {
  const category = Object.values(CATEGORY_PAGES).find((page) =>
    matchesCatalogCategory(product, page.category)
  )?.category;
  const types = new Set(tagsWith(product, 'type:'));
  const materials = new Set(tagsWith(product, 'material:'));
  const gender = tagsWith(product, 'gender:')[0];
  const otherGender = tagsWith(candidate, 'gender:')[0];
  return (
    (category && matchesCatalogCategory(candidate, category) ? 8 : 0) +
    tagsWith(candidate, 'type:').filter((tag) => types.has(tag)).length * 4 +
    (candidate.vendor && candidate.vendor === product.vendor ? 2 : 0) +
    tagsWith(candidate, 'material:').filter((tag) => materials.has(tag)).length -
    (gender && otherGender && gender !== otherGender ? 10 : 0)
  );
}

/** Same kind of item first (category, then bag type), then the same brand and material; never the other gender's. */
export function rankRelated<T extends RelatedProductInput>(product: T, candidates: T[]): T[] {
  const mensWalletPage = isMensLeatherWallet(product);
  const score = (candidate: T) => {
    if (mensWalletPage) {
      if (isMensLeatherWallet(candidate)) return 300 + baseScore(product, candidate);
      if (isMensCrossbody(candidate)) return 200 + baseScore(product, candidate);
    }
    return baseScore(product, candidate);
  };
  return candidates
    .map((candidate, index) => ({ candidate, index, score: score(candidate) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ candidate }) => candidate);
}
