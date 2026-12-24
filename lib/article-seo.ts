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
  'leather-types-nappa-grained-saffiano-woven': {
    title: 'מה זה עור נאפה? ההבדל מעור מגורען, סאפיאנו ועור קלוע | קלומית',
    description:
      'מה זה עור נאפה? עור חלק ורך במיוחד. ההבדל מעור מגורען, סאפיאנו ועור קלוע, ואיזה סוג מתאים לתיק יומיומי, לתיק ערב או לארנק.',
  },
  'how-to-tell-real-leather-bag': {
    title: 'Genuine leather מה זה? ואיך מזהים עור אמיתי מול faux leather | קלומית',
    description:
      'Genuine leather מה זה? ואיך מזהים עור אמיתי מול faux leather: תווית, שולי העור, נקבוביות ולחיצה. Vera Pelle הוא עור אמיתי; PU ו-Faux Leather הם דמוי עור.',
  },
};

export function articleSeoOverride(handle: string): ArticleSeoOverride | undefined {
  return ARTICLE_SEO_OVERRIDES[handle] ?? ARTICLE_SEO_OVERRIDES[decodeURIComponent(handle)];
}
