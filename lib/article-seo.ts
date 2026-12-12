/**
 * Per-handle SEO overrides for blog articles (title/description for SERP).
 */
export interface ArticleSeoOverride {
  title: string;
  description: string;
}

export const ARTICLE_SEO_OVERRIDES: Record<string, ArticleSeoOverride> = {
  'mario-valentino-or-valentino-garavani': {
    title: 'מריו ולנטינו או ולנטינו גאראווני? ההבדל בין שני המותגים | קלומית',
    description:
      'מריו ולנטינו (Mario Valentino) ולנטינו גאראווני (Valentino Garavani) הם שני בתי אופנה נפרדים. מה ההבדל, מה קובע ההסכם מ-1979, ואיך מזהים איזה ולנטינו ביד.',
  },
};

export function articleSeoOverride(handle: string): ArticleSeoOverride | undefined {
  return ARTICLE_SEO_OVERRIDES[handle] ?? ARTICLE_SEO_OVERRIDES[decodeURIComponent(handle)];
}
